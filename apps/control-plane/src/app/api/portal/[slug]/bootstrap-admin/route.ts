import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { companies } from "@/lib/schema";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { generateBootstrapPassword, hashPassword } from "@/lib/portal-auth";
import { requireDevAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";
const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";
const bodySchema = z.object({
  fullName: z.string().trim().min(2).max(120).default("Portal Administrator"),
  employeeNumber: z.string().trim().min(2).max(40).default("ADMIN-001"),
  username: z.string().trim().min(3).max(80).default("admin"),
});

/** One-time first employee/admin bootstrap. Protected by the local setup guard. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const denied = requireDevAuth(req);
  if (denied) return denied;
  const { slug } = await ctx.params;
  try {
    const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    const input = parsed.data;
    const [company] = await db.select().from(companies).where(and(
      eq(companies.installationId, installationId), eq(companies.slug, slug)
    )).limit(1);
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    const existing = await db.execute(sql`SELECT id FROM employee_credentials WHERE company_id = ${company.id} LIMIT 1`);
    const rows = (existing as any).rows ?? existing;
    if (Array.isArray(rows) && rows.length) return NextResponse.json({ error: "Portal admin already exists for this institution" }, { status: 409 });

    const password = generateBootstrapPassword();
    const passwordHash = hashPassword(password);
    const parts = input.fullName.trim().split(/\s+/);
    const firstName = parts.shift() || "Portal";
    const lastName = parts.join(" ") || "Administrator";
    const inserted = await db.execute(sql`
      INSERT INTO employees (company_id, employee_number, first_name, last_name, role_id, status, hire_date)
      VALUES (${company.id}, ${input.employeeNumber}, ${firstName}, ${lastName},
        (SELECT id FROM company_roles WHERE company_id = ${company.id} AND code = 'company_admin' LIMIT 1),
        'active', CURRENT_DATE)
      ON CONFLICT (company_id, employee_number) DO NOTHING RETURNING id
    `);
    let employeeId = ((inserted as any).rows ?? inserted)?.[0]?.id as string | undefined;
    if (!employeeId) {
      const found = await db.execute(sql`SELECT id FROM employees WHERE company_id = ${company.id} AND employee_number = ${input.employeeNumber} LIMIT 1`);
      employeeId = ((found as any).rows ?? found)?.[0]?.id;
    }
    if (!employeeId) return NextResponse.json({ error: "Could not create employee record" }, { status: 500 });
    await db.execute(sql`
      UPDATE employees SET role_id = (
        SELECT id FROM company_roles WHERE company_id = ${company.id} AND code = 'company_admin' LIMIT 1
      ), updated_at = now()
      WHERE id = ${employeeId} AND company_id = ${company.id} AND role_id IS NULL
    `);

    await db.execute(sql`
      INSERT INTO employee_credentials (company_id, employee_id, username, password_hash, must_change_password)
      VALUES (${company.id}, ${employeeId}, ${input.username}, ${passwordHash}, true)
    `);
    await db.execute(sql`
      INSERT INTO audit_events (company_id, actor, action, resource_type, resource_id, metadata)
      VALUES (${company.id}, 'bootstrap', 'portal.admin_bootstrapped', 'employee', ${employeeId},
        ${JSON.stringify({ username: input.username })}::jsonb)
    `);
    return NextResponse.json({
      username: input.username, password, employeeId,
      message: "Save this password now. It will not be shown again.",
      loginPath: `/portal/${slug}`,
    });
  } catch (e: any) {
    if (e?.code === "23505") return NextResponse.json({ error: "Username or employee already exists" }, { status: 409 });
    return NextResponse.json({ error: "Bootstrap failed — ensure migrations 0002, 0004, 0005 and 0006 are applied", detail: process.env.NODE_ENV === "development" ? String(e) : undefined }, { status: 500 });
  }
}
