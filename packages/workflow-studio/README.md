# @petrus/workflow-studio

Visual workflow designer for approvals and operational processes.

| Layer | Technology |
|---|---|
| Editor UI | `@xyflow/react` (MIT), to be added as a dependency |
| Definition storage | Postgres `workflow_definitions` |
| Execution | `@petrus/workflows` + Temporal |

The designer never approves purchases or mutates cases by itself; it publishes versioned JSON that the runtime executes.

Status: scaffold. The complaint workflow already runs in `@petrus/workflows` without the visual designer.
