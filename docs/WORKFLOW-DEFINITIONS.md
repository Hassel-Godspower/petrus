# PETRUS Workflow Definitions — Phase E

## Purpose

The Workflow Studio stores institution-scoped, validated workflow definitions in the customer-owned PostgreSQL database. It is a definition and governance layer, not a workflow execution engine.

Temporal remains the intended durable execution runtime. The existing complaint workflow integration is separate; this phase does not translate arbitrary JSON definitions into Temporal workflows or start Temporal executions when a definition is published.

## Definition contract

Definitions use schema version `1.0.0` and contain:

- A trigger: manual, event, or schedule.
- Ordered step records: task, approval, evidence, or notification.
- Optional role/department assignment.
- Optional controlled SOP reference containing both key and version.
- Evidence requirements.
- Explicit approval role for approval steps.
- KPI event hooks, including verified task and SOP compliance outcomes.
- Optional transitions between declared step IDs.

The schema validates required trigger fields, unique step IDs, and transition references. It does not yet evaluate transition expressions or execute schedules/events.

## Lifecycle and versioning

- New records are created as `draft`.
- Drafts may be edited.
- Publishing changes a draft to `published` and records `published_at`.
- Published and archived versions are immutable through the API.
- To change a published workflow, create a new version using the same key and the next MAJOR.MINOR.PATCH version. Version uniqueness is scoped to the institution.
- Legacy `active` and `deprecated` records remain readable for compatibility.

## Access and isolation

- Definitions are always selected through the authenticated institution and current PETRUS installation.
- Portal sessions may manage definitions only when the employee is the company administrator or has `workflow:manage` / wildcard permission.
- Installation setup-token access remains available for controlled administration.
- Create, save, publish, and archive operations write audit events.
- The API does not accept a company identifier that can override a portal session's company scope.

## SOP and KPI design compatibility

Definitions can carry SOP key/version references, evidence requirements, employee task steps, supervisor approval roles, and KPI event hooks. This preserves the future Workforce Performance & Compliance design:

1. Employee completion declaration is distinct from supervisor verification.
2. Verified outcomes—not unreviewed employee declarations—are the source for compliance KPI calculations.
3. Each execution must retain the exact SOP version referenced at assignment time.

This phase does not create SOP document storage, task instances, verification records, or KPI calculations. Those belong to a later workforce vertical.

## Operator verification

1. Apply migrations through `0007_workflow_definition_lifecycle.sql`.
2. Sign in as a company administrator or use the installation setup credential.
3. Open `/workflows`, select an institution, and save a valid draft.
4. Confirm it appears in the saved versions list with `draft` status.
5. Publish the draft and confirm it becomes `published`.
6. Attempt to publish or edit the same version again; the API must reject it.
7. Create a new version with the same key and a new version number.
8. Inspect `audit_events` for create and publish actions.
9. Confirm that a portal session for one institution cannot list, edit, or publish another institution's definitions.

No production Temporal mapping or execution is implied by these checks.
