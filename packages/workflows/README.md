# @petrus/workflows

PETRUS Temporal workers and durable approval workflows.

## What this package is

- **Owned by HighValue / PETRUS** — workflow *definitions* and activities for oil & gas cases.
- Depends on upstream **Temporal** (MIT) at runtime; does not vendor Temporal server source.

## Workflows

| Workflow | File | Purpose |
|----------|------|---------|
| `complaintWorkflow` | `src/workflows/complaint.ts` | Employee complaint approval chain |

## Run worker (dev)

```bash
# Terminal A: Temporal (from repo root)
docker compose -f docker-compose.workflows.yml --profile temporal up -d temporal temporal-postgresql temporal-ui

# Terminal B: migrations applied, DATABASE_URL set
cd packages/workflows
pnpm install
pnpm worker:dev
```

## Signals

| Signal | Effect |
|--------|--------|
| `approve` | Management approval |
| `reject` | Reject and close |
| `escalate` | Escalate then wait again |
| `resolve` | Record resolution text |
| `acknowledge` | Originator acknowledgement |

## Security

Worker needs `DATABASE_URL` to the **customer** PETRUS database only.  
No outbound calls to HighValue.
