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
  { name: "Company Administrator", code: "company_admin", permissions: ["company:*","facility:*","department:*","module:read","workforce:admin","audit:read"] },
  { name: "Management", code: "management", permissions: ["dashboard:read","reports:read","approvals:manage"] },
  { name: "HR Manager", code: "hr_manager", permissions: ["workforce:manage","attendance:read","reports:workforce"] },
  { name: "Facility Manager", code: "facility_manager", permissions: ["facility:assigned","reports:facility"] },
  { name: "Employee", code: "employee", permissions: ["profile:self","attendance:self","tasks:self"] },
  { name: "Auditor", code: "auditor", permissions: ["audit:read","reports:read"] },
];

export async function GET(req: NextRequest) {
  const denied = requireDevAuth(req);
  try {
    if (denied) {
      const session = await resolvePortalSession(req);
      if (!session) return denied;
      const [company] = await db.select({
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
        brandPrimary: companies.brandPrimary,
        brandAccent: companies.brandAccent,
        logoUrl: companies.logoUrl,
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
    return NextResponse.json({ error: "Database unavailable. Run migrations and check DATABASE_URL." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const denied = requireDevAuth(req);
  if (denied) return denied;
  try {
    const parsed = companyInputSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
    const input = parsed.data;
    const slug = slugify(input.name);
    if (!slug) return NextResponse.json({ error: "Company name cannot produce a valid URL slug." }, { status: 400 });

    const allowed = new Set(moduleCatalogue.map((m) => m.key));
    const unknown = input.modules.filter((m) => !allowed.has(m as any));
    if (unknown.length) return NextResponse.json({ error: "Unknown module keys", unknown }, { status: 400 });

    const selectedModules = input.modules.map((key) => ({
      key, status: moduleCatalogue.find((m) => m.key === key)?.availability || "planned",
    }));

    const result = await db.transaction(async (tx) => {
      const [company] = await tx.insert(companies).values({
        installationId, name: input.name, slug,
        legalName: input.legalName || null,
        registrationNumber: input.registrationNumber || null,
        country: input.country, timezone: input.timezone, currency: input.currency,
        logoUrl: input.logoUrl || null, brandPrimary: input.brandPrimary,
        brandAccent: input.brandAccent, operatingModel: input.operatingModel,
      }).returning();

      const facilityRows = await tx.insert(facilities).values(input.facilities.map((f) => ({
        companyId: company.id, name: f.name, code: f.code.toUpperCase(),
        type: f.type, country: f.country, region: f.region || null,
      }))).returning();

      const departmentRows = input.departments.length ? await tx.insert(departments).values(input.departments.map((d) => ({
        companyId: company.id, name: d.name, code: d.code.toUpperCase(),
      }))).returning() : [];

      const moduleRows = selectedModules.length ? await tx.insert(companyModules).values(selectedModules.map((m) => ({
        companyId: company.id, moduleKey: m.key, status: m.status, configuration: {},
      }))).returning() : [];

      const roleRows = await tx.insert(companyRoles).values(defaultRoles.map((r) => ({ companyId: company.id, ...r }))).returning();

      const provision = provisionInstitutionalApp({
        companyId: company.id, companyName: company.name, slug: company.slug,
        brandPrimary: company.brandPrimary, brandAccent: company.brandAccent,
        logoUrl: company.logoUrl, modules: moduleRows.map((m) => m.moduleKey),
        accessMode: input.accessMode || "local",
        publicBaseUrl: input.publicBaseUrl || null,
        customDomain: input.customDomain || null,
        gatewaySlugHint: input.gatewaySlugHint || slug,
        roles: roleRows.map((r) => ({ code: r.code, name: r.name })),
        departments: departmentRows.map((d) => ({ code: d.code, name: d.name })),
      });

      const [updatedCompany] = await tx.update(companies).set({
        publicBaseUrl: provision.publicBaseUrl,
        accessMode: input.accessMode || "local",
        gatewaySlug: provision.gatewaySlug,
        customDomain: input.customDomain || null,
        portalEnabled: true,
        appConfig: provision.appConfig as any,
        updatedAt: new Date(),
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
  } catch (e: any) {
    if (e?.code === "23505") return NextResponse.json({ error: "A company with this slug or a duplicate facility/department code already exists in this installation." }, { status: 409 });
    return NextResponse.json({ error: "Company generation failed", detail: process.env.NODE_ENV === "development" ? String(e) : undefined }, { status: 500 });
  }
}
