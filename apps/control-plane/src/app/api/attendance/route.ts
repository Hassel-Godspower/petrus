import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  attendanceEvents,
  employees,
  auditEvents,
  companies,
} from "@/lib/schema";
import { checkInOutSchema, correctionSchema } from "@/lib/attendance";
import { requireCompanyWorkforceAccess } from "@/lib/portal-session";
import { desc, eq, and, gte, lte } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * GET /api/attendance?companyId=&employeeId=&from=&to=
 * List attendance events (optional filters).
 */
export async function GET(req: NextRequest) {
  const companyId = req.nextUrl.searchParams.get("companyId");
  if (!companyId) {
    return NextResponse.json(
      { error: "companyId query parameter is required" },
      { status: 400 }
    );
  }

  const denied = await requireCompanyWorkforceAccess(req, companyId, "attendance:read");
  if (denied) return denied;

  const employeeId = req.nextUrl.searchParams.get("employeeId");
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");

  try {
    const conditions = [eq(attendanceEvents.companyId, companyId)];
    if (employeeId) conditions.push(eq(attendanceEvents.employeeId, employeeId));
    if (from) conditions.push(gte(attendanceEvents.eventAt, new Date(from)));
    if (to) conditions.push(lte(attendanceEvents.eventAt, new Date(to)));

    const rows = await db
      .select()
      .from(attendanceEvents)
      .where(and(...conditions))
      .orderBy(desc(attendanceEvents.eventAt))
      .limit(500);

    return NextResponse.json({ events: rows });
  } catch {
    return NextResponse.json(
      { error: "Database unavailable. Run migrations and check DATABASE_URL." },
      { status: 503 }
    );
  }
}

/**
 * POST /api/attendance
 * Record a check-in, check-out, or supervisor correction.
 *
 * Body:
 * - Standard: checkInOutSchema
 * - Correction: correctionSchema (requires correctedBy + notes)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || typeof body.companyId !== "string" || !body.companyId) {
      return NextResponse.json({ error: "A valid companyId is required" }, { status: 400 });
    }
    const isCorrection = body.eventType === "correction" || body.correctedBy;
    const denied = await requireCompanyWorkforceAccess(
      req,
      typeof body.companyId === "string" ? body.companyId : "",
      "attendance:manage"
    );
    if (denied) return denied;

    if (isCorrection) {
      return handleCorrection(body);
    }
    return handleCheckInOut(body);
  } catch (e: any) {
    return NextResponse.json(
      {
        error: "Attendance recording failed",
        detail:
          process.env.NODE_ENV === "development" ? String(e) : undefined,
      },
      { status: 500 }
    );
  }
}

async function handleCheckInOut(body: unknown) {
  const parsed = checkInOutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const [company] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.id, input.companyId))
    .limit(1);
  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  const [employee] = await db
    .select()
    .from(employees)
    .where(
      and(
        eq(employees.id, input.employeeId),
        eq(employees.companyId, input.companyId)
      )
    )
    .limit(1);
  if (!employee) {
    return NextResponse.json(
      { error: "Employee not found in this company" },
      { status: 404 }
    );
  }
  if (employee.status !== "active") {
    return NextResponse.json(
      { error: "Employee is not active", status: employee.status },
      { status: 403 }
    );
  }

  // Simple duplicate prevention: same employee + same eventType within 60 seconds
  const recentCutoff = new Date(Date.now() - 60_000);
  const recent = await db
    .select({ id: attendanceEvents.id })
    .from(attendanceEvents)
    .where(
      and(
        eq(attendanceEvents.companyId, input.companyId),
        eq(attendanceEvents.employeeId, input.employeeId),
        eq(attendanceEvents.eventType, input.eventType),
        gte(attendanceEvents.eventAt, recentCutoff)
      )
    )
    .limit(1);
  if (recent.length) {
    return NextResponse.json(
      {
        error: "Duplicate registration prevented",
        message: "Same event type already recorded within the last 60 seconds.",
      },
      { status: 409 }
    );
  }

  const eventAt = input.eventAt ? new Date(input.eventAt) : new Date();

  const [row] = await db
    .insert(attendanceEvents)
    .values({
      companyId: input.companyId,
      employeeId: input.employeeId,
      facilityId: input.facilityId || employee.facilityId || null,
      eventType: input.eventType,
      eventAt,
      source: "kiosk",
      deviceId: input.deviceId || null,
      identificationMethod: input.identificationMethod,
      notes: input.notes || null,
    })
    .returning();

  await db.insert(auditEvents).values({
    companyId: input.companyId,
    actor: `employee:${employee.employeeNumber}`,
    action: `attendance.${input.eventType}`,
    resourceType: "attendance_event",
    resourceId: row.id,
    metadata: {
      employeeId: employee.id,
      employeeNumber: employee.employeeNumber,
      facilityId: row.facilityId,
      source: "kiosk",
    },
  });

  return NextResponse.json(
    {
      event: row,
      employee: {
        id: employee.id,
        employeeNumber: employee.employeeNumber,
        firstName: employee.firstName,
        lastName: employee.lastName,
      },
    },
    { status: 201 }
  );
}

async function handleCorrection(body: unknown) {
  const parsed = correctionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const [employee] = await db
    .select()
    .from(employees)
    .where(
      and(
        eq(employees.id, input.employeeId),
        eq(employees.companyId, input.companyId)
      )
    )
    .limit(1);
  if (!employee) {
    return NextResponse.json(
      { error: "Employee not found in this company" },
      { status: 404 }
    );
  }

  const [supervisor] = await db
    .select()
    .from(employees)
    .where(
      and(
        eq(employees.id, input.correctedBy),
        eq(employees.companyId, input.companyId)
      )
    )
    .limit(1);
  if (!supervisor) {
    return NextResponse.json(
      { error: "Correcting supervisor not found in this company" },
      { status: 404 }
    );
  }

  const [row] = await db
    .insert(attendanceEvents)
    .values({
      companyId: input.companyId,
      employeeId: input.employeeId,
      facilityId: input.facilityId || employee.facilityId || null,
      eventType: "correction",
      eventAt: new Date(input.eventAt),
      source: "supervisor",
      deviceId: input.deviceId || null,
      identificationMethod: input.identificationMethod,
      notes: input.notes,
      correctedBy: input.correctedBy,
    })
    .returning();

  await db.insert(auditEvents).values({
    companyId: input.companyId,
    actor: `supervisor:${supervisor.employeeNumber}`,
    action: "attendance.correction",
    resourceType: "attendance_event",
    resourceId: row.id,
    metadata: {
      employeeId: employee.id,
      employeeNumber: employee.employeeNumber,
      correctedEventType: input.eventType,
      reason: input.notes,
    },
  });

  return NextResponse.json({ event: row }, { status: 201 });
}
