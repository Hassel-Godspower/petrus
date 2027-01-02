import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { companies } from "@/lib/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const installationId =
  process.env.PETRUS_INSTALLATION_ID || "local-installation";

/**
 * Public institutional app config (no secrets).
 * Staff clients download this after opening the portal link.
 */
export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ slug: string }> }
) {
  const { slug } = await ctx.params;
  try {
    const rows = await db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.installationId, installationId),
          eq(companies.slug, slug),
          eq(companies.portalEnabled, true)
        )
      )
      .limit(1);

    const company = rows[0];
    if (!company) {
      return NextResponse.json({ error: "Institution not found" }, { status: 404 });
    }

    const config =
      (company.appConfig as Record<string, unknown>) &&
      Object.keys(company.appConfig as object).length > 0
        ? company.appConfig
        : {
            schemaVersion: "1.0.0",
            product: "PETRUS",
            companyId: company.id,
            companyName: company.name,
            slug: company.slug,
            branding: {
              primary: company.brandPrimary,
              accent: company.brandAccent,
              logoUrl: company.logoUrl,
            },
            serverBaseUrl: company.publicBaseUrl,
            portalPath: `/portal/${company.slug}`,
          };

    return NextResponse.json({
      config,
      portalUrl: `${company.publicBaseUrl || ""}/portal/${company.slug}`,
    });
  } catch {
    return NextResponse.json(
      { error: "Portal unavailable" },
      { status: 503 }
    );
  }
}
