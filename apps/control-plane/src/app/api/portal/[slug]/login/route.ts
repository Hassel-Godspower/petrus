import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { companies } from "@/lib/schema";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { hashToken, newDeviceKey, newSessionToken, verifyPassword } from "@/lib/portal-auth";
import { PORTAL_SESSION_COOKIE } from "@/lib/portal-session";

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
      FROM employee_credentials c JOIN employees e ON e.id = c.employee_id AND e.company_id = c.company_id
      WHERE c.company_id = ${company.id} AND lower(c.username) = lower(${username}) LIMIT 1
    `);
    const rows = (result as any).rows ?? result;
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row || row.disabled_at || !verifyPassword(password, row.password_hash as string)) {
      await db.execute(sql`
        INSERT INTO audit_events (company_id, actor, action, resource_type, metadata)
        VALUES (${company.id}, 'anonymous', 'portal.login_failed', 'portal_session',
          ${JSON.stringify({ username, reason: row?.disabled_at ? "disabled" : "invalid_credentials" })}::jsonb)
      `);
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }
    if (row.employee_status !== "active") return NextResponse.json({ error: "Account inactive" }, { status: 403 });

    const token = newSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);
    const deviceKey = newDeviceKey();
    const device = await db.execute(sql`
      INSERT INTO devices (company_id, employee_id, device_key, label, platform, user_agent, last_seen_at)
      VALUES (${company.id}, ${row.employee_id}, ${deviceKey}, ${deviceLabel || platform + " browser"},
        ${platform}, ${req.headers.get("user-agent") || null}, now()) RETURNING id
    `);
    const deviceRows = (device as any).rows ?? device;
    const deviceId = Array.isArray(deviceRows) ? deviceRows[0]?.id ?? null : null;
    await db.execute(sql`
      INSERT INTO portal_sessions (company_id, employee_id, device_id, token_hash, expires_at, device_label)
      VALUES (${company.id}, ${row.employee_id}, ${deviceId}, ${tokenHash}, ${expiresAt.toISOString()}, ${deviceLabel || null})
    `);
    await db.execute(sql`UPDATE employee_credentials SET last_login_at = now(), updated_at = now() WHERE id = ${row.credential_id}`);
    await db.execute(sql`
      INSERT INTO audit_events (company_id, actor, action, resource_type, resource_id, metadata)
      VALUES (${company.id}, ${`employee:${row.employee_number}`}, 'portal.login', 'portal_session',
        (SELECT id::text FROM portal_sessions WHERE token_hash = ${tokenHash}),
        ${JSON.stringify({ platform })}::jsonb)
    `);

    const response = NextResponse.json({
      expiresAt: expiresAt.toISOString(),
      employee: { id: row.employee_id, fullName: row.full_name, employeeNumber: row.employee_number },
      company: { id: company.id, name: company.name, slug: company.slug },
      portalPath: `/portal/${company.slug}`,
    });
    response.cookies.set(PORTAL_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
