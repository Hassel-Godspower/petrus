import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { resolvePortalSession, PORTAL_SESSION_COOKIE } from "@/lib/portal-session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  try {
    const session = await resolvePortalSession(req, { slug });
    if (session) {
      await db.execute(sql`
        UPDATE portal_sessions SET revoked_at = now()
        WHERE id = ${session.sessionId} AND revoked_at IS NULL
      `);
      await db.execute(sql`
        INSERT INTO audit_events (company_id, actor, action, resource_type, resource_id, metadata)
        VALUES (${session.companyId}, ${`employee:${session.employeeNumber}`},
          'portal.logout', 'portal_session', ${session.sessionId},
          ${JSON.stringify({ deviceId: session.deviceId })}::jsonb)
      `);
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(PORTAL_SESSION_COOKIE, "", {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", expires: new Date(0),
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
