import { NextRequest, NextResponse } from "next/server";
import { resolvePortalSession } from "@/lib/portal-session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  try {
    const session = await resolvePortalSession(req, { slug });
    if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });
    const response = NextResponse.json({
      authenticated: true,
      employee: {
        id: session.employeeId,
        employeeNumber: session.employeeNumber,
        fullName: session.fullName,
      },
      company: { id: session.companyId, name: session.companyName, slug: session.companySlug },
      role: session.roleCode,
      permissions: session.permissions,
      expiresAt: session.expiresAt.toISOString(),
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json({ error: "Session validation unavailable" }, { status: 503 });
  }
}
