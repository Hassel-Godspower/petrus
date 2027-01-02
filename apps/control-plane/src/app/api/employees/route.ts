import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { employees, auditEvents, companies, departments, facilities } from "@/lib/schema";
import { employeeInputSchema } from "@/lib/employee";
import { requireCompanyWorkforceAccess, resolvePortalSession, isCompanyWideWorkforceAdmin, isWithinOrganizationalScope } from "@/lib/portal-session";
import { desc, eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const companyId = req.nextUrl.searchParams.get("companyId");
  if (!companyId) return NextResponse.json({ error: "companyId query parameter is required" }, { status: 400 });
  const denied = await requireCompanyWorkforceAccess(req, companyId, "workforce:read");
  if (denied) return denied;
  try {
    const session = await resolvePortalSession(req, { companyId });
    const conditions = [eq(employees.companyId, companyId)];
    if (session && !isCompanyWideWorkforceAdmin(session)) {
      if (!session.departmentId && !session.facilityId) {
        conditions.push(eq(employees.id, session.employeeId));
      } else {
        if (session.departmentId) conditions.push(eq(employees.departmentId, session.departmentId));
        if (session.facilityId) conditions.push(eq(employees.facilityId, session.facilityId));
      }
    }
    const rows = await db.select().from(employees).where(and(...conditions)).orderBy(desc(employees.createdAt));
    return NextResponse.json({ employees: rows });
  } catch {
    return NextResponse.json({ error: "Database unavailable. Run migrations and check DATABASE_URL." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsed = employeeInputSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
    const input = parsed.data;
    const denied = await requireCompanyWorkforceAccess(req, input.companyId, "workforce:manage");
    if (denied) return denied;

    const session = await resolvePortalSession(req, { companyId: input.companyId });
    if (session && !isCompanyWideWorkforceAdmin(session)) {
      const target = { departmentId: input.departmentId ?? null, facilityId: input.facilityId ?? null };
      if (!session.departmentId && !session.facilityId) {
        return NextResponse.json({ error: "Your account has no organizational scope for employee administration." }, { status: 403 });
      }
      if (!isWithinOrganizationalScope(session, target)) {
        return NextResponse.json({ error: "You cannot create employees outside your assigned department and facility." }, { status: 403 });
      }
    }

    const [company] = await db.select({ id: companies.id }).from(companies).where(eq(companies.id, input.companyId)).limit(1);
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    if (input.departmentId) {
      const [department] = await db.select({ id: departments.id }).from(departments)
        .where(and(eq(departments.id, input.departmentId), eq(departments.companyId, input.companyId))).limit(1);
      if (!department) return NextResponse.json({ error: "Department does not belong to this institution." }, { status: 400 });
    }
    if (input.facilityId) {
      const [facility] = await db.select({ id: facilities.id }).from(facilities)
        .where(and(eq(facilities.id, input.facilityId), eq(facilities.companyId, input.companyId))).limit(1);
      if (!facility) return NextResponse.json({ error: "Facility does not belong to this institution." }, { status: 400 });
    }

    const [row] = await db.insert(employees).values({
      companyId: input.companyId, employeeNumber: input.employeeNumber.toUpperCase(),
      firstName: input.firstName, lastName: input.lastName, email: input.email || null,
      phone: input.phone || null, departmentId: input.departmentId || null,
      facilityId: input.facilityId || null, roleId: input.roleId || null,
      status: input.status, hireDate: input.hireDate ? new Date(input.hireDate) : null,
    }).returning();

    await db.insert(auditEvents).values({
      companyId: input.companyId,
      actor: session ? `employee:${session.employeeNumber}` : "installation-admin",
      action: "employee.created", resourceType: "employee", resourceId: row.id,
      metadata: { employeeNumber: row.employeeNumber, departmentId: row.departmentId, facilityId: row.facilityId },
    });
    return NextResponse.json({ employee: row }, { status: 201 });
  } catch (e: any) {
    if (e?.code === "23505") return NextResponse.json({ error: "An employee with this number or email already exists in the company." }, { status: 409 });
    return NextResponse.json({ error: "Employee creation failed", detail: process.env.NODE_ENV === "development" ? String(e) : undefined }, { status: 500 });
  }
}
