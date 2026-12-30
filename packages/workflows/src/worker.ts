/**
 * PETRUS Temporal worker
 * Runs inside customer infrastructure. Connects to customer Temporal server
 * and customer PostgreSQL only — no HighValue endpoints.
 */

import { NativeConnection, Worker } from "@temporalio/worker";
import * as activities from "./activities/case-activities.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const TEMPORAL_ADDRESS = process.env.TEMPORAL_ADDRESS || "localhost:7233";
const TEMPORAL_NAMESPACE = process.env.TEMPORAL_NAMESPACE || "petrus";
const TASK_QUEUE = process.env.PETRUS_TASK_QUEUE || "petrus-approvals";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required for PETRUS workflow activities");
    process.exit(1);
  }

  const connection = await NativeConnection.connect({
    address: TEMPORAL_ADDRESS,
  });

  const workflowsPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "workflows"
  );

  const worker = await Worker.create({
    connection,
    namespace: TEMPORAL_NAMESPACE,
    taskQueue: TASK_QUEUE,
    workflowsPath,
    activities,
  });

  console.log(
    `PETRUS workflow worker started · queue=${TASK_QUEUE} · namespace=${TEMPORAL_NAMESPACE} · temporal=${TEMPORAL_ADDRESS}`
  );

  await worker.run();
}

main().catch((err) => {
  console.error("PETRUS worker failed:", err);
  process.exit(1);
});
