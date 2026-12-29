import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const installationId =
    process.env.PETRUS_INSTALLATION_ID || "local-installation";
  const version = "0.1.1";

  try {
    await db.execute(sql`select 1`);
    return NextResponse.json({
      status: "ok",
      service: "petrus-control-plane",
      version,
      installationId,
      database: "connected",
      timestamp: new Date().toISOString(),
      capabilities: [
        "company-generator",
        "employees",
        "attendance-kiosk",
        "audit",
      ],
    });
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        service: "petrus-control-plane",
        version,
        installationId,
        database: "unavailable",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
