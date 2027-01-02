import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { companies } from "@/lib/schema";
import { requireDevAuth } from "@/lib/auth";
import { resolvePortalSession } from "@/lib/portal-session";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const setupDenied = requireDevAuth(req);
  if (setupDenied) {
    let session;
    try { session = await resolvePortalSession(req, { companyId: id }); }
    catch { return NextResponse.json({ error: "Authentication service unavailable" }, { status: 503 }); }
    if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    if (session.roleCode !== "company_admin" && !session.permissions.includes("company:read") && !session.permissions.includes("company:manage")) {
      return NextResponse.json({ error: "Institution read permission is required." }, { status: 403 });
    }
  }
  const company = (await db.select().from(companies).where(eq(companies.id, id)).limit(1))[0];
  return company ? NextResponse.json({ company }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
