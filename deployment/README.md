# PETRUS Workflow Engine Integration

This directory configures **optional** workflow engines for PETRUS.  
Upstream engines are **not** vendored in full; PETRUS ships integration, configuration, and worker code only.

| Profile | Engine | Licence | Command |
|---------|--------|---------|---------|
| `temporal` | Temporal + PETRUS worker | MIT | `docker compose -f docker-compose.yml -f docker-compose.workflows.yml --profile temporal up -d` |
| `flowable` | Flowable REST | Apache 2.0 | `... --profile flowable up -d` |
| `activepieces` | Activepieces CE | MIT core | `... --profile activepieces up -d` |
| `nodered` | Node-RED | Apache 2.0 | `... --profile nodered up -d` |
| `langflow` | Langflow | MIT | `... --profile langflow up -d` |

## Primary path (approvals)

1. Apply migrations including `0003_cases_and_workflows.sql`.
2. Start Temporal profile.
3. Ensure `DATABASE_URL` points at the PETRUS Postgres.
4. `POST /api/cases` with `caseType: "complaint"` and `startWorkflow: true`.
5. Signal approve/reject via Temporal client (API extension in a later drop).

## Activepieces rule

Set `AP_EDITION=ce`. Never include `packages/ee/` in any PETRUS offline bundle.

## Security

- Bind engine UIs to private networks only.
- No mandatory connection to HighValue.
- OT (Node-RED): read-only integrations by default; never wire to SIS without engineering approval.
