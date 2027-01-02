import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { employees, auditEvents, companies } from "@/lib/schema";
import { employeeInputSchema } from "@/lib/employee";
import { requireCompanyWorkforceAccess } from "@/lib/portal-session";
import { desc, eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * GET /api/employees?companyId=<uuid>
 * List employees for a company (installation-scoped via company ownership).
 */
export async function GET(req: NextRequest) {
  const companyId = req.nextUrl.searchParams.get("companyId");
  if (!companyId) {
    return NextResponse.json(
      { error: "companyId query parameter is required" },
      { status: 400 }
    );
  }
  const denied = await requireCompanyWorkforceAccess(req, companyId, "workforce:read");
  if (denied) return denied;

  try {
    const rows = await db
      .select()
      .from(employees)
      .where(eq(employees.companyId, companyId))
      .orderBy(desc(employees.createdAt));
    return NextResponse.json({ employees: rows });
  } catch {
    return NextResponse.json(
      { error: "Database unavailable. Run migrations and check DATABASE_URL." },
      { status: 503 }
    );
  }
}

/**
 * POST /api/employees
 * Create an employee record under a company.
 */
export async function POST(req: NextRequest) {
  try {
    const parsed = employeeInputSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const input = parsed.data;
    const denied = await requireCompanyWorkforceAccess(req, input.companyId, "workforce:manage");
    if (denied) return denied;

    // Ensure company exists
    const [company] = await db
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.id, input.companyId))
      .limit(1);
    if (!company) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    const [row] = await db
      .insert(employees)
      .values({
        companyId: input.companyId,
        employeeNumber: input.employeeNumber.toUpperCase(),
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email || null,
        phone: input.phone || null,
        departmentId: input.departmentId || null,
        facilityId: input.facilityId || null,
        roleId: input.roleId || null,
        status: input.status,
        hireDate: input.hireDate ? new Date(input.hireDate) : null,
      })
      .returning();

    await db.insert(auditEvents).values({
      companyId: input.companyId,
      actor: "local-admin",
      action: "employee.created",
      resourceType: "employee",
      resourceId: row.id,
      metadata: {
        employeeNumber: row.employeeNumber,
        name: `${row.firstName} ${row.lastName}`,
      },
    });

    return NextResponse.json({ employee: row }, { status: 201 });
  } catch (e: any) {
    if (e?.code === "23505") {
      return NextResponse.json(
        {
          error:
            "An employee with this number or email already exists in the company.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      {
        error: "Employee creation failed",
        detail:
          process.env.NODE_ENV === "development" ? String(e) : undefined,
      },
      { status: 500 }
    );
  }
}
