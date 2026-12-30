/**
 * PETRUS employee complaint workflow (Temporal).
 * Matches the master directive flow:
 *   SUBMIT → INTAKE → CLASSIFY/ASSIGN → REVIEW → MANAGEMENT APPROVAL →
 *   RESOLUTION → EMPLOYEE ACK → CLOSURE
 *
 * Versioning: change workflowId / use Temporal patching for in-flight compatibility.
 */

import { proxyActivities, defineSignal, setHandler, condition } from "@temporalio/workflow";
import type * as activities from "../activities/case-activities.js";

const { updateCaseStatus, notifyAssignee, recordWorkflowSignal } = proxyActivities<
  typeof activities
>({
  startToCloseTimeout: "2 minutes",
  retry: { maximumAttempts: 5 },
});

export const approveSignal = defineSignal<[{ actor: string; comment?: string }]>("approve");
export const rejectSignal = defineSignal<[{ actor: string; comment: string }]>("reject");
export const escalateSignal = defineSignal<[{ actor: string; comment?: string }]>("escalate");
export const resolveSignal = defineSignal<[{ actor: string; resolution: string }]>("resolve");
export const acknowledgeSignal = defineSignal<[{ actor: string }]>("acknowledge");

export interface ComplaintWorkflowInput {
  caseId: string;
  companyId: string;
  originatorEmployeeId?: string;
  intakeAssigneeEmployeeId?: string;
  managementAssigneeEmployeeId?: string;
}

export async function complaintWorkflow(input: ComplaintWorkflowInput): Promise<{
  status: string;
}> {
  let decision: "approved" | "rejected" | "escalated" | null = null;
  let resolution: string | null = null;
  let acknowledged = false;
  let lastActor = "system";

  setHandler(approveSignal, ({ actor, comment }) => {
    lastActor = actor;
    decision = "approved";
    void recordWorkflowSignal({
      caseId: input.caseId,
      companyId: input.companyId,
      actor,
      signal: "approve",
      payload: { comment },
    });
  });

  setHandler(rejectSignal, ({ actor, comment }) => {
    lastActor = actor;
    decision = "rejected";
    void recordWorkflowSignal({
      caseId: input.caseId,
      companyId: input.companyId,
      actor,
      signal: "reject",
      payload: { comment },
    });
  });

  setHandler(escalateSignal, ({ actor, comment }) => {
    lastActor = actor;
    decision = "escalated";
    void recordWorkflowSignal({
      caseId: input.caseId,
      companyId: input.companyId,
      actor,
      signal: "escalate",
      payload: { comment },
    });
  });

  setHandler(resolveSignal, ({ actor, resolution: r }) => {
    lastActor = actor;
    resolution = r;
  });

  setHandler(acknowledgeSignal, ({ actor }) => {
    lastActor = actor;
    acknowledged = true;
  });

  // 1. Submitted → intake
  await updateCaseStatus({
    caseId: input.caseId,
    companyId: input.companyId,
    status: "submitted",
    actor: "workflow:complaint",
  });

  await updateCaseStatus({
    caseId: input.caseId,
    companyId: input.companyId,
    status: "in_review",
    actor: "workflow:complaint",
    assigneeEmployeeId: input.intakeAssigneeEmployeeId ?? null,
    comment: "Routed to department / HR intake",
  });

  if (input.intakeAssigneeEmployeeId) {
    await notifyAssignee({
      caseId: input.caseId,
      companyId: input.companyId,
      assigneeEmployeeId: input.intakeAssigneeEmployeeId,
      message: "New complaint awaiting intake review",
    });
  }

  // 2. Wait for management decision (approve / reject / escalate)
  await updateCaseStatus({
    caseId: input.caseId,
    companyId: input.companyId,
    status: "pending_approval",
    actor: "workflow:complaint",
    assigneeEmployeeId: input.managementAssigneeEmployeeId ?? null,
  });

  await condition(() => decision !== null);

  if (decision === "rejected") {
    await updateCaseStatus({
      caseId: input.caseId,
      companyId: input.companyId,
      status: "rejected",
      actor: lastActor,
      comment: "Complaint rejected",
    });
    await updateCaseStatus({
      caseId: input.caseId,
      companyId: input.companyId,
      status: "closed",
      actor: "workflow:complaint",
    });
    return { status: "rejected" };
  }

  if (decision === "escalated") {
    await updateCaseStatus({
      caseId: input.caseId,
      companyId: input.companyId,
      status: "escalated",
      actor: lastActor,
    });
    // Escalation path: wait again for a final approve/reject
    decision = null;
    await condition(() => decision === "approved" || decision === "rejected");
    if (decision === "rejected") {
      await updateCaseStatus({
        caseId: input.caseId,
        companyId: input.companyId,
        status: "rejected",
        actor: lastActor,
      });
      await updateCaseStatus({
        caseId: input.caseId,
        companyId: input.companyId,
        status: "closed",
        actor: "workflow:complaint",
      });
      return { status: "rejected" };
    }
  }

  // 3. Approved → resolution
  await updateCaseStatus({
    caseId: input.caseId,
    companyId: input.companyId,
    status: "approved",
    actor: lastActor,
  });

  await condition(() => resolution !== null);

  await updateCaseStatus({
    caseId: input.caseId,
    companyId: input.companyId,
    status: "in_review",
    actor: lastActor,
    comment: resolution ?? "Resolution recorded",
    metadata: { resolution },
  });

  // 4. Employee acknowledgement (optional timeout could be added)
  if (input.originatorEmployeeId) {
    await notifyAssignee({
      caseId: input.caseId,
      companyId: input.companyId,
      assigneeEmployeeId: input.originatorEmployeeId,
      message: "Please acknowledge the resolution of your complaint",
    });
    await condition(() => acknowledged);
  }

  await updateCaseStatus({
    caseId: input.caseId,
    companyId: input.companyId,
    status: "closed",
    actor: "workflow:complaint",
    comment: "Complaint closed after resolution and acknowledgement",
  });

  return { status: "closed" };
}
