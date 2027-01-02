import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { resolvePortalSession, PORTAL_SESSION_COOKIE } from "@/lib/portal-session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string; deviceId: string }> }) {
  const { slug, deviceId } = await ctx.params;
  try {
    const session = await resolvePortalSession(req, { slug });
    if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const result = await db.execute(sql`
      UPDATE devices SET revoked_at = now()
      WHERE id = ${deviceId} AND company_id = ${session.companyId}
        AND employee_id = ${session.employeeId} AND revoked_at IS NULL
      RETURNING id
    `);
    const rows = (result as any).rows ?? result;
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "Active device not found for this employee" }, { status: 404 });
    }
    await db.execute(sql`
      UPDATE portal_sessions SET revoked_at = now()
      WHERE device_id = ${deviceId} AND company_id = ${session.companyId}
        AND employee_id = ${session.employeeId} AND revoked_at IS NULL
    `);
    await db.execute(sql`
      INSERT INTO audit_events (company_id, actor, action, resource_type, resource_id, metadata)
      VALUES (${session.companyId}, ${`employee:${session.employeeNumber}`},
        'portal.device_revoked', 'device', ${deviceId},
        ${JSON.stringify({ revokedBySession: session.sessionId })}::jsonb)
    `);
    const response = NextResponse.json({ ok: true, revokedDeviceId: deviceId });
    if (session.deviceId === deviceId) {
      response.cookies.set(PORTAL_SESSION_COOKIE, "", {
        httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/", expires: new Date(0),
      });
    }
    return response;
  } catch {
    return NextResponse.json({ error: "Device revocation failed" }, { status: 500 });
  }
}
