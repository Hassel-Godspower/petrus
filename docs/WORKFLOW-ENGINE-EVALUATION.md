# PETRUS Workflow Engine Evaluation

**Status:** Decision design  
**Version:** 0.1.1  
**Context:** Configurable complaints, leave, procurement, maintenance, laboratory approvals, document approvals, and operational exceptions.

---

## 1. Requirements from the master directive

- Configurable approval routes and escalations per company.
- Workflow versioning: in-flight cases keep the version under which they were created.
- Unique reference numbers, status, comments, attachments, assignment, history, closure.
- Long-running processes (days/weeks), retries, human tasks.
- No LLM-generated production workflow code.
- Runs inside customer-controlled infrastructure (online or offline).
- Aligns with modular monolith first; extract only when needed.

---

## 2. Candidates

| Engine | Type | Licence (verify at adopt time) | Strengths | Risks for PETRUS |
|--------|------|--------------------------------|-----------|------------------|
| **Temporal** | Durable execution / workflow-as-code | MIT | Excellent retries, timers, versioning patterns, polyglot, strong observability | Operational complexity (server + workers); workflows are code, not pure BPMN |
| **Flowable** | BPMN 2.0 engine | Apache 2.0 (engine) | Visual BPMN, forms, human tasks, mature process model | Java stack vs Node/TS primary; embedding/ops model must be clear |
| **n8n** | Low-code automation | Sustainable Use License (restrictive for redistribution) | Fast integration prototypes | Licence not suitable for embedding in commercial product without careful legal review |
| **Custom lightweight** | State machine in Postgres | N/A | Minimal deps, full control | Re-implementing durability, timers, versioning is costly long-term |

**Excluded for now:** Camunda commercial editions (cost/complexity), Airflow (batch-oriented, not human approvals).

---

## 3. Recommendation

### Primary: **Temporal** for durable business workflows

**Why**

1. **Durability** — Approvals that wait days survive process restarts without custom cron/job tables.
2. **Versioning** — Workflow versioning and patching models match “in-flight cases keep their definition”.
3. **Language fit** — Official TypeScript SDK matches PETRUS stack (Node/TS).
4. **Licence** — MIT is compatible with commercial redistribution of a self-hosted product.
5. **Observability** — Clear history events map well to PETRUS audit requirements.
6. **Master directive** already lists Temporal under open-source evaluation.

### Secondary / complementary: **BPMN design layer later**

If customers demand visual process designers, introduce Flowable (or Camunda self-managed) as an optional modelling front-end that **exports** definitions executed by Temporal activities, **or** run Flowable as a separate optional module. Do not dual-run two engines for the same case types in v1.

### Do not embed n8n

Use n8n only as an external integration reference or optional customer-side tool, not as a PETRUS dependency, until licence terms are confirmed acceptable for redistribution.

---

## 4. Architecture sketch (Temporal)

```text
PETRUS control plane (Next.js + API)
        │
        │ startWorkflow / signal / query
        ▼
Temporal client (TypeScript)
        │
        ▼
Temporal Server (customer-hosted; Compose/K8s)
        │
        ▼
PETRUS worker(s)
  ├── activities: notify, update case row, write audit, call integrations
  └── workflows: complaint, leave, purchase_req, maintenance, lab_approval, ...
        │
        ▼
PostgreSQL (case records + audit)  ← system of record for business data
```

**Rules**

- Temporal stores execution state; PETRUS Postgres remains the business system of record (case payload, documents, status for reporting).
- Each company installation runs its own Temporal namespace or entirely separate Temporal cluster for strong isolation.
- Workflow definitions are versioned application code shipped with PETRUS releases — not generated per customer by an LLM.

---

## 5. Case model (shared, engine-agnostic)

Every formal submission:

| Field | Purpose |
|-------|---------|
| `reference_number` | Human-visible unique ID |
| `company_id` | Isolation |
| `type` / `classification` | Template key (complaint, leave, …) |
| `workflow_version` | Definition version at start |
| `status` | draft → submitted → in_review → approved/rejected → closed |
| `priority` | Routing / SLA |
| `originator_employee_id` | Who submitted |
| `assignee_employee_id` | Current actor |
| `payload` (jsonb) | Type-specific fields |
| `history` / audit events | Immutable trail |

Workflow versioning: changing a template creates a new version; open cases continue on the old workflow code path (Temporal workflow versioning / patched definitions).

---

## 6. Implementation phases

| Phase | Work |
|-------|------|
| W0 | Case tables migration + reference number generator + API skeleton |
| W1 | Temporal Compose service + worker package `@petrus/workflows` |
| W2 | First template: **employee complaint** (matches master directive diagram) |
| W3 | Leave request + purchase requisition templates |
| W4 | UI: submit case, inbox, approve/reject, history |
| W5 | Escalation timers + SLA signals |
| W6 | Optional Flowable modeller export (post-v1.0 if demanded) |

---

## 7. Operational considerations

- **Offline / air-gapped:** Bundle Temporal server image in the offline installer; no SaaS Temporal Cloud dependency.
- **Sizing:** Small operators — single Temporal + worker next to control plane. Large — dedicated Temporal cluster, multiple workers.
- **Security:** Temporal mTLS between client/worker/server; no exposure of Temporal UI to the public internet without auth.
- **Backup:** Temporal persistence + PETRUS Postgres both in backup runbooks.

---

## 8. Decision summary

| Question | Answer |
|----------|--------|
| Default engine for PETRUS v1 | **Temporal** |
| BPMN visual designer in v1 | No (document as future optional) |
| n8n embedded | No |
| Custom-only state machine | Rejected as primary long-term solution |
| Licence posture | Prefer MIT / Apache 2.0; re-check before each release |

---

## 9. Next engineering action

When ready to implement W0–W2:

1. Add `cases` / `case_events` tables (migration 0003).
2. Add `packages/workflows` with Temporal worker and one complaint workflow.
3. Extend `docker-compose.yml` with Temporal (dev profile) documented as optional for small installs that only need synchronous approvals first.

Until then, the Company Generator and attendance workflows remain synchronous API + audit only.
