# Activepieces Community Edition for PETRUS

**Upstream:** activepieces/activepieces  
**Licence:** MIT for core; **commercial** for `packages/ee/` — **do not ship ee/**

## Role

Optional n8n-like visual integration builder for connectors (email, webhooks, ERP adapters).  
**Not** the system of record for regulated approvals — use Temporal for those.

## Start

```bash
# Set strong secrets in .env: AP_ENCRYPTION_KEY, AP_JWT_SECRET
docker compose -f docker-compose.workflows.yml --profile activepieces up -d
# UI: http://localhost:8082
```

`AP_EDITION=ce` is set in Compose. Do not switch to enterprise edition inside PETRUS product builds.

## Fork / modify policy

If forking for deeper PETRUS integration:

1. Remove or never build `packages/ee/`.
2. Keep MIT attribution.
3. Record version + digest in third-party register / SBOM.
