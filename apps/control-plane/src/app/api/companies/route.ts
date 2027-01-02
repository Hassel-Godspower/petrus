import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  companies, facilities, departments, companyModules, companyRoles,
  auditEvents, institutionalApps,
} from "@/lib/schema";
import { companyInputSchema, slugify, moduleCatalogue } from "@/lib/company";
import { provisionInstitutionalApp } from "@/lib/provisioning";
import { requireDevAuth } from "@/lib/auth";
import { resolvePortalSession } from "@/lib/portal-session";
import { and, desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";

const defaultRoles = [
  { name: "Company Administrator", code: "company_admin", permissions: ["company:*","facility:*","department:*","module:read","workforce:admin","audit:read","access:manage","role:read"], isSystem: true },
  { name: "Management", code: "management", permissions: ["dashboard:read","reports:read","approvals:manage"], isSystem: true },
  { name: "Chief Executive Officer", code: "ceo", permissions: ["dashboard:read","reports:read","reports:enterprise","facility:read","workforce:read","approvals:read","audit:read"], isSystem: true },
  { name: "Executive", code: "executive", permissions: ["dashboard:read","reports:read","reports:enterprise","facility:read","workforce:read","approvals:read"], isSystem: true },
  { name: "Department Manager", code: "department_manager", permissions: ["dashboard:read","reports:read","reports:department","workforce:read","workforce:manage","workflow:read","workflow:manage","approvals:manage"], isSystem: true },
  { name: "Supervisor", code: "supervisor", permissions: ["dashboard:read","workforce:read","attendance:read","tasks:read","tasks:verify","approvals:manage"], isSystem: true },
  { name: "HR Manager", code: "hr_manager", permissions: ["workforce:manage","attendance:read","reports:workforce"], isSystem: true },
  { name: "HSE Officer", code: "hse_officer", permissions: ["dashboard:read","hse:read","hse:manage","safety:read","safety:manage","reports:hse"], isSystem: true },
  { name: "Finance Officer", code: "finance_officer", permissions: ["dashboard:read","finance:read","finance:manage","approvals:read","reports:finance"], isSystem: true },
  { name: "IT Administrator", code: "it_administrator", permissions: ["dashboard:read","identity:read","identity:manage","device:read","device:manage","system:read"], isSystem: true },
  { name: "Facility Manager", code: "facility_manager", permissions: ["facility:assigned","reports:facility"], isSystem: true },
  { name: "Employee", code: "employee", permissions: ["profile:self","attendance:self","tasks:self","documents:self"], isSystem: true },
  { name: "Auditor", code: "auditor", permissions: ["audit:read","reports:read"], isSystem: true },
];

export async function GET(req: NextRequest) {
  const denied = requireDevAuth(req);
  try {
    if (denied) {
      const session = await resolvePortalSession(req);
      if (!session) return denied;
      const [company] = await db.select({
        id: companies.id, name: companies.name, slug: companies.slug,
        brandPrimary: companies.brandPrimary, brandAccent: companies.brandAccent, logoUrl: companies.logoUrl,
      }).from(companies).where(and(
        eq(companies.id, session.companyId),
        eq(companies.installationId, installationId)
      )).limit(1);
      return NextResponse.json({ companies: company ? [company] : [] });
    }
    const rows = await db.select().from(companies)
      .where(eq(companies.installationId, installationId))
      .orderBy(desc(companies.createdAt));
    return NextResponse.json({ companies: rows });
  } catch {
    return NextResponse.json({ error: "PETRUS could not load company environments. Check database connectivity and applied migrations." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const denied = requireDevAuth(req);
  if (denied) return NextResponse.json({ error: "Application setup is not authorised in this installation. Sign in with an authorised setup administrator." }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "The setup request was not valid JSON. Refresh the page and submit the form again." }, { status: 400 });
  }

  const parsed = companyInputSchema.safeParse(body);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const messages = [...flattened.formErrors, ...Object.entries(flattened.fieldErrors).flatMap(([field, errors]) => (errors || []).map(message => `${field}: ${message}`))];
    return NextResponse.json({ error: "Some institution settings need attention.", details: flattened, messages }, { status: 400 });
  }

  const input = parsed.data;
  const slug = slugify(input.name);
  if (!slug) return NextResponse.json({ error: "The institution name cannot be converted into a valid portal address. Use letters or numbers in the name." }, { status: 400 });

  const allowed = new Set(moduleCatalogue.map(m => m.key));
  const unknown = input.modules.filter(m => !allowed.has(m as any));
  if (unknown.length) return NextResponse.json({ error: `Unknown module selection: ${unknown.join(", ")}. Refresh the installer and choose from the available modules.` }, { status: 400 });

  const selectedModules = input.modules.map(key => ({
    key, status: moduleCatalogue.find(m => m.key === key)?.availability || "planned",
  }));

  try {
    const result = await db.transaction(async tx => {
      const [company] = await tx.insert(companies).values({
        installationId, name: input.name, slug,
        legalName: input.legalName || null,
        registrationNumber: input.registrationNumber || null,
        country: input.country, timezone: input.timezone, currency: input.currency,
        logoUrl: input.logoUrl || null, brandPrimary: input.brandPrimary,
        brandAccent: input.brandAccent, operatingModel: input.operatingModel,
      }).returning();

      const facilityRows = await tx.insert(facilities).values(input.facilities.map(f => ({
        companyId: company.id, name: f.name, code: f.code.toUpperCase(),
        type: f.type, country: f.country, region: f.region || null,
      }))).returning();

      const departmentRows = input.departments.length ? await tx.insert(departments).values(input.departments.map(d => ({
        companyId: company.id, name: d.name, code: d.code.toUpperCase(),
      }))).returning() : [];

      const moduleRows = selectedModules.length ? await tx.insert(companyModules).values(selectedModules.map(m => ({
        companyId: company.id, moduleKey: m.key, status: m.status, configuration: {},
      }))).returning() : [];

      const roleRows = await tx.insert(companyRoles).values(defaultRoles.map(r => ({ companyId: company.id, ...r }))).returning();

      const provision = provisionInstitutionalApp({
        companyId: company.id, companyName: company.name, slug: company.slug,
        brandPrimary: company.brandPrimary, brandAccent: company.brandAccent,
        logoUrl: company.logoUrl, modules: moduleRows.map(m => m.moduleKey),
        accessMode: input.accessMode || "local",
        publicBaseUrl: input.publicBaseUrl || null,
        customDomain: input.customDomain || null,
        gatewaySlugHint: input.gatewaySlugHint || slug,
        roles: roleRows.map(r => ({ code: r.code, name: r.name })),
        departments: departmentRows.map(d => ({ code: d.code, name: d.name })),
      });

      const [updatedCompany] = await tx.update(companies).set({
        publicBaseUrl: provision.publicBaseUrl,
        accessMode: input.accessMode || "local",
        gatewaySlug: provision.gatewaySlug,
        customDomain: input.customDomain || null,
        portalEnabled: true, appConfig: provision.appConfig as any, updatedAt: new Date(),
      }).where(eq(companies.id, company.id)).returning();

      await tx.insert(institutionalApps).values({
        companyId: company.id, packageVersion: "1.0.0",
        config: provision.appConfig as any, status: "active", publishedAt: new Date(),
      });
      await tx.insert(auditEvents).values({
        companyId: company.id, actor: "local-setup-wizard",
        action: "company.generated", resourceType: "company", resourceId: company.id,
        metadata: {
          operatingModel: input.operatingModel, facilityCount: facilityRows.length,
          moduleCount: moduleRows.length, staffPortalUrl: provision.staffPortalUrl,
          accessMode: input.accessMode || "local",
        },
      });
      return { company: updatedCompany || company, facilities: facilityRows, departments: departmentRows, modules: moduleRows, roles: roleRows, provision };
    });

    return NextResponse.json({
      company: result.company,
      generated: { facilities: result.facilities.length, departments: result.departments.length, modules: result.modules.length, roles: result.roles.length },
      application: {
        staffPortalUrl: result.provision.staffPortalUrl, adminUrl: result.provision.adminUrl,
        downloadConfigUrl: result.provision.downloadConfigUrl, publicBaseUrl: result.provision.publicBaseUrl,
        gatewaySlug: result.provision.gatewaySlug, appConfig: result.provision.appConfig,
      },
    }, { status: 201 });
  } catch (error: unknown) {
    const databaseError = error as { code?: string; constraint?: string };
    if (databaseError?.code === "23505") {
      return NextResponse.json({ error: "An institution with this portal slug or one of its facility or department codes already exists. Choose a different institution name or facility code." }, { status: 409 });
    }
    if (databaseError?.code === "ECONNREFUSED" || databaseError?.code === "57P03") {
      return NextResponse.json({ error: "PETRUS cannot reach its PostgreSQL database. Check the database service and DATABASE_URL, then retry." }, { status: 503 });
    }
    return NextResponse.json({ error: "PETRUS could not complete application provisioning. No partial institution setup was committed. Check server logs and database health before retrying." }, { status: 500 });
  }
}
