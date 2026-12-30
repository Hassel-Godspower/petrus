import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireDevAuth } from "@/lib/auth";
import { z } from "zod";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const createCaseSchema = z.object({
  companyId: z.string().uuid(),
  caseType: z.enum([
    "complaint",
    "leave",
    "purchase_requisition",
    "maintenance",
    "lab_approval",
    "document_approval",
    "other",
  ]),
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().max(10000).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  classification: z.string().max(80).optional(),
  originatorEmployeeId: z.string().uuid().optional().nullable(),
  facilityId: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  payload: z.record(z.unknown()).optional(),
  startWorkflow: z.boolean().default(true),
  intakeAssigneeEmployeeId: z.string().uuid().optional().nullable(),
  managementAssigneeEmployeeId: z.string().uuid().optional().nullable(),
});

function refNumber(caseType: string): string {
  const prefix = caseType.slice(0, 3).toUpperCase();
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${ts}-${rnd}`;
}

/**
 * GET /api/cases?companyId=
 */
export async function GET(req: NextRequest) {
  const denied = requireDevAuth(req);
  if (denied) return denied;

  const companyId = req.nextUrl.searchParams.get("companyId");
  if (!companyId) {
    return NextResponse.json({ error: "companyId required" }, { status: 400 });
  }

  try {
    const result = await db.execute(sql`
      SELECT * FROM cases
      WHERE company_id = ${companyId}
      ORDER BY created_at DESC
      LIMIT 200
    `);
    return NextResponse.json({ cases: result.rows ?? result });
  } catch (e: any) {
    return NextResponse.json(
      {
        error: "Database unavailable or cases migration not applied",
        detail: process.env.NODE_ENV === "development" ? String(e) : undefined,
      },
      { status: 503 }
    );
  }
}

/**
 * POST /api/cases — create case and optionally start Temporal complaint workflow
 */
export async function POST(req: NextRequest) {
  const denied = requireDevAuth(req);
  if (denied) return denied;

  try {
    const parsed = createCaseSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const input = parsed.data;
    const referenceNumber = refNumber(input.caseType);

    const insert = await db.execute(sql`
      INSERT INTO cases (
        company_id, reference_number, case_type, classification, priority,
        status, subject, description, payload,
        workflow_engine, workflow_version,
        originator_employee_id, facility_id, department_id, submitted_at
      ) VALUES (
        ${input.companyId},
        ${referenceNumber},
        ${input.caseType},
        ${input.classification ?? null},
        ${input.priority},
        'submitted',
        ${input.subject},
        ${input.description ?? null},
        ${JSON.stringify(input.payload ?? {})}::jsonb,
        'temporal',
        '1.0.0',
        ${input.originatorEmployeeId ?? null},
        ${input.facilityId ?? null},
        ${input.departmentId ?? null},
        now()
      )
      RETURNING *
    `);

    const rows = (insert as any).rows ?? insert;
    const caseRow = Array.isArray(rows) ? rows[0] : rows;
    const caseId = caseRow.id as string;

    await db.execute(sql`
      INSERT INTO case_events (case_id, company_id, actor, action, to_status, comment)
      VALUES (${caseId}, ${input.companyId}, 'api', 'submitted', 'submitted', 'Case created')
    `);

    let workflowId: string | null = null;

    if (input.startWorkflow && input.caseType === "complaint") {
      workflowId = `complaint-${caseId}`;
      try {
        // Dynamic import so control-plane builds even when worker package is not installed yet
        const { startComplaintWorkflow } = await import(
          /* webpackIgnore: true */ "../../../../../../packages/workflows/src/client"
        );
        await startComplaintWorkflow(
          {
            caseId,
            companyId: input.companyId,
            originatorEmployeeId: input.originatorEmployeeId ?? undefined,
            intakeAssigneeEmployeeId: input.intakeAssigneeEmployeeId ?? undefined,
            managementAssigneeEmployeeId: input.managementAssigneeEmployeeId ?? undefined,
          },
          workflowId
        );
        await db.execute(sql`
          UPDATE cases SET workflow_id = ${workflowId}, workflow_run_id = ${workflowId}
          WHERE id = ${caseId}
        `);
      } catch (wfErr: any) {
        // Case is still created; workflow can be started later when Temporal is up
        console.error("Temporal start failed (case retained):", wfErr?.message || wfErr);
        workflowId = null;
      }
    }

    return NextResponse.json(
      { case: caseRow, workflowId, referenceNumber },
      { status: 201 }
    );
  } catch (e: any) {
    if (e?.code === "23505") {
      return NextResponse.json({ error: "Duplicate reference number" }, { status: 409 });
    }
    return NextResponse.json(
      {
        error: "Case creation failed",
        detail: process.env.NODE_ENV === "development" ? String(e) : undefined,
      },
      { status: 500 }
    );
  }
}
