import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { companies } from "@/lib/schema";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { hashToken, newDeviceKey, newSessionToken, verifyPassword } from "@/lib/portal-auth";

export const dynamic = "force-dynamic";
const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";
const bodySchema = z.object({
  username: z.string().trim().min(2).max(80),
  password: z.string().min(6).max(200),
  deviceLabel: z.string().trim().max(120).optional(),
  platform: z.enum(["web", "windows", "android", "ios", "pwa", "other"]).default("web"),
});

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  try {
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid login payload" }, { status: 400 });
    const { username, password, deviceLabel, platform } = parsed.data;
    const [company] = await db.select().from(companies).where(and(
      eq(companies.installationId, installationId), eq(companies.slug, slug),
      eq(companies.portalEnabled, true)
    )).limit(1);
    if (!company) return NextResponse.json({ error: "Institution not found" }, { status: 404 });

    const result = await db.execute(sql`
      SELECT c.id AS credential_id, c.employee_id, c.password_hash, c.disabled_at,
        concat_ws(' ', e.first_name, e.last_name) AS full_name,
        e.employee_number, e.status AS employee_status
      FROM employee_credentials c JOIN employees e ON e.id = c.employee_id
      WHERE c.company_id = ${company.id} AND lower(c.username) = lower(${username}) LIMIT 1
    `);
    const rows = (result as any).rows ?? result;
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row || row.disabled_at) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    if (row.employee_status !== "active") return NextResponse.json({ error: "Account inactive" }, { status: 403 });
    if (!verifyPassword(password, row.password_hash as string)) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

    const token = newSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);
    const deviceKey = newDeviceKey();
    let deviceId: string | null = null;
    const device = await db.execute(sql`
      INSERT INTO devices (company_id, employee_id, device_key, label, platform, user_agent, last_seen_at)
      VALUES (${company.id}, ${row.employee_id}, ${deviceKey}, ${deviceLabel || platform + " browser"},
        ${platform}, ${req.headers.get("user-agent") || null}, now()) RETURNING id
    `);
    const deviceRows = (device as any).rows ?? device;
    deviceId = Array.isArray(deviceRows) ? deviceRows[0]?.id ?? null : null;
    await db.execute(sql`
      INSERT INTO portal_sessions (company_id, employee_id, device_id, token_hash, expires_at, device_label)
      VALUES (${company.id}, ${row.employee_id}, ${deviceId}, ${tokenHash}, ${expiresAt.toISOString()}, ${deviceLabel || null})
    `);
    await db.execute(sql`UPDATE employee_credentials SET last_login_at = now(), updated_at = now() WHERE id = ${row.credential_id}`);
    return NextResponse.json({
      token, expiresAt: expiresAt.toISOString(),
      employee: { id: row.employee_id, fullName: row.full_name, employeeNumber: row.employee_number },
      company: { id: company.id, name: company.name, slug: company.slug },
      deviceKey, portalPath: `/portal/${company.slug}`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: "Login failed", detail: process.env.NODE_ENV === "development" ? String(e) : undefined }, { status: 500 });
  }
}
