# Database

Apply the initial schema to the customer-owned PostgreSQL database:

```bash
psql "$DATABASE_URL" -f database/migrations/0001_initial.sql
```

Drizzle schema definitions live in `apps/control-plane/src/lib/schema.ts`. The SQL migration is retained as a deterministic bootstrap migration for deployment scripts. The current API scopes company list operations by `PETRUS_INSTALLATION_ID`; production hardening must add explicit actor/company authorization and database row-level policies before multiple independent companies share one installation.
