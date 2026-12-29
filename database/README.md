# PETRUS Database

Customer-owned PostgreSQL is the system of record for every installation.

## Apply migrations

```bash
# Preferred (tracks applied migrations)
pnpm db:migrate

# Or manually
psql "$DATABASE_URL" -f database/migrations/0001_initial.sql
psql "$DATABASE_URL" -f database/migrations/0002_identity_and_attendance.sql
```

## Schema ownership

- Drizzle definitions: `apps/control-plane/src/lib/schema.ts`
- SQL migrations: `database/migrations/*.sql` (lexical order, tracked in `schema_migrations`)

## Tables (current)

| Table                 | Purpose                                      |
|-----------------------|----------------------------------------------|
| companies             | Company identity & operating model           |
| facilities            | Sites, fields, platforms, plants             |
| departments           | Organisational units                         |
| company_modules       | Selected capability modules                  |
| company_roles         | Role & permission templates                  |
| employees             | Workforce master records                     |
| users                 | Local / OIDC identity mapping                |
| sessions              | Short-lived session tokens                   |
| attendance_events     | Daily registration / kiosk events            |
| audit_events          | Tamper-evident action history                |
| installation_settings | Installation-level configuration             |
| schema_migrations     | Applied migration tracking                   |

All business data is scoped by `company_id` (and ultimately by the independent installation). Multi-company group installations require additional RLS before production use.
