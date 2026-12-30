/**
 * PETRUS Temporal activities — side effects against customer PostgreSQL.
 * Activities are the only place workflows touch the database or external systems.
 */

import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});

export interface UpdateCaseStatusInput {
  caseId: string;
  companyId: string;
  status: string;
  actor: string;
  comment?: string;
  assigneeEmployeeId?: string | null;
  metadata?: Record<string, unknown>;
}

export async function updateCaseStatus(input: UpdateCaseStatusInput): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      `SELECT status FROM cases WHERE id = $1 AND company_id = $2`,
      [input.caseId, input.companyId]
    );
    if (!current.rows[0]) {
      throw new Error(`Case not found: ${input.caseId}`);
    }
    const fromStatus = current.rows[0].status as string;

    await client.query(
      `UPDATE cases SET
         status = $1,
         assignee_employee_id = COALESCE($2, assignee_employee_id),
         updated_at = now(),
         closed_at = CASE WHEN $1 IN ('closed', 'cancelled') THEN now() ELSE closed_at END
       WHERE id = $3 AND company_id = $4`,
      [input.status, input.assigneeEmployeeId ?? null, input.caseId, input.companyId]
    );

    await client.query(
      `INSERT INTO case_events
         (case_id, company_id, actor, action, from_status, to_status, comment, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        input.caseId,
        input.companyId,
        input.actor,
        `status.${input.status}`,
        fromStatus,
        input.status,
        input.comment ?? null,
        JSON.stringify(input.metadata ?? {}),
      ]
    );

    await client.query(
      `INSERT INTO audit_events
         (company_id, actor, action, resource_type, resource_id, metadata)
       VALUES ($1, $2, $3, 'case', $4, $5)`,
      [
        input.companyId,
        input.actor,
        `case.${input.status}`,
        input.caseId,
        JSON.stringify({ fromStatus, toStatus: input.status, ...(input.metadata ?? {}) }),
      ]
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function notifyAssignee(input: {
  caseId: string;
  companyId: string;
  assigneeEmployeeId: string;
  message: string;
}): Promise<void> {
  // Placeholder: wire to PETRUS communication centre / email later.
  // Must not fail the workflow if notification channel is down — log only.
  console.log(
    `[PETRUS notify] case=${input.caseId} assignee=${input.assigneeEmployeeId}: ${input.message}`
  );
}

export async function recordWorkflowSignal(input: {
  caseId: string;
  companyId: string;
  actor: string;
  signal: string;
  payload?: Record<string, unknown>;
}): Promise<void> {
  await pool.query(
    `INSERT INTO case_events
       (case_id, company_id, actor, action, comment, metadata)
     VALUES ($1, $2, $3, 'workflow_signal', $4, $5)`,
    [
      input.caseId,
      input.companyId,
      input.actor,
      input.signal,
      JSON.stringify(input.payload ?? {}),
    ]
  );
}
