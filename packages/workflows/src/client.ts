/**
 * PETRUS Temporal client helpers — used by the control-plane API
 * to start workflows and send signals.
 */

import { Client, Connection } from "@temporalio/client";
import {
  complaintWorkflow,
  approveSignal,
  rejectSignal,
  escalateSignal,
  resolveSignal,
  acknowledgeSignal,
  type ComplaintWorkflowInput,
} from "./workflows/complaint.js";

const TEMPORAL_ADDRESS = process.env.TEMPORAL_ADDRESS || "localhost:7233";
const TEMPORAL_NAMESPACE = process.env.TEMPORAL_NAMESPACE || "petrus";
const TASK_QUEUE = process.env.PETRUS_TASK_QUEUE || "petrus-approvals";

let clientPromise: Promise<Client> | null = null;

export async function getTemporalClient(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const connection = await Connection.connect({ address: TEMPORAL_ADDRESS });
      return new Client({ connection, namespace: TEMPORAL_NAMESPACE });
    })();
  }
  return clientPromise;
}

export async function startComplaintWorkflow(
  input: ComplaintWorkflowInput,
  workflowId: string
): Promise<string> {
  const client = await getTemporalClient();
  const handle = await client.workflow.start(complaintWorkflow, {
    taskQueue: TASK_QUEUE,
    workflowId,
    args: [input],
  });
  return handle.workflowId;
}

export async function signalCase(
  workflowId: string,
  signal: "approve" | "reject" | "escalate" | "resolve" | "acknowledge",
  payload: Record<string, unknown>
): Promise<void> {
  const client = await getTemporalClient();
  const handle = client.workflow.getHandle(workflowId);
  switch (signal) {
    case "approve":
      await handle.signal(approveSignal, payload as { actor: string; comment?: string });
      break;
    case "reject":
      await handle.signal(rejectSignal, payload as { actor: string; comment: string });
      break;
    case "escalate":
      await handle.signal(escalateSignal, payload as { actor: string; comment?: string });
      break;
    case "resolve":
      await handle.signal(resolveSignal, payload as { actor: string; resolution: string });
      break;
    case "acknowledge":
      await handle.signal(acknowledgeSignal, payload as { actor: string });
      break;
  }
}

export { complaintWorkflow };
