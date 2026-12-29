# PETRUS Engineering Log

**Product:** PETRUS v0.1.0 → v0.1.1 foundation hardening  
**Owner:** HighValue Solutions  
**Date started:** 2026-12-29  

## Session 1 — Foundation Audit & First Hardening (2026-12-29)

### Completed
- Full extraction and inventory of `petrus-foundation-v0.1.0.zip` (43 → 48 files after hardening).
- Confirmed clean PETROCORE → PETRUS rename (zero residual references).
- Architecture assessment, working/incomplete features, defects and security gaps documented.
- Extended database schema with employees, users, sessions, attendance_events.
- New migration `0002_identity_and_attendance.sql`.
- Replaced brittle single-file migrator with ordered, tracked migrator (`schema_migrations`).
- Hardened production Dockerfile (multi-stage, healthcheck, non-root, reduced surface).
- Split Compose: `docker-compose.yml` (production, internal network) + `docker-compose.dev.yml`.
- Rewrote Deployment Manager CLI (v0.1.1) with version, structured logging, updated image tags.
- Added development-only auth guard (`src/lib/auth.ts`) and wired it into companies API.
- Cleaned company generator route for readability and auth integration.
- Updated `.env.example`, database README, package versions to 0.1.1.
- Created this engineering log and migration report.

### Blockers observed
- Host has only ~1.2 GiB RAM. Full `pnpm install` / `npm install` of the Next.js 15 tree OOMs.
- Consequence: `pnpm-lock.yaml` cannot be generated in this workspace. Must be produced on a machine with ≥4 GiB available RAM (GitHub Codespaces / CI recommended).

### Migration Report (v0.1.0 → v0.1.1 working tree)

| Area | Change | Reason | Risk |
|------|--------|--------|------|
| Database | Added `employees`, `users`, `sessions`, `attendance_events` | Required for workforce + attendance terminal + future OIDC | Low – additive, installation-scoped |
| Migrations | New sequential SQL + tracked migrator | Reproducible, versioned schema evolution | Low |
| Dockerfile | Multi-stage, non-root, healthcheck, prune | Smaller attack surface, production readiness | Medium – must re-test image once lockfile exists |
| Compose | Separate dev/prod files | Dev convenience without weakening production isolation | Low |
| Auth | Development-only guard middleware | Prevent completely open control plane during early development | Low – still not production IAM |
| CLI | Logging + version + image tag 0.1.1 | Operator experience | None |
| Versions | package.json → 0.1.1 | Track foundation hardening | None |

No existing tables, APIs or documented contracts were removed. All changes preserve the customer-owned, no-mandatory-vendor-access model.

### Next priorities (when RAM / Codespaces available)
1. Generate and commit `pnpm-lock.yaml`.
2. Run `pnpm typecheck && pnpm build`.
3. Bring up Postgres via `docker compose -f docker-compose.dev.yml up -d db` and apply migrations.
4. Smoke-test company generator + health endpoint.
5. Scaffold attendance registration API + kiosk UI shell.
6. Keycloak / OIDC integration design.
7. Begin workflow engine evaluation (Temporal vs Flowable).

### Acceptance criteria still outstanding for first milestone
- Full offline install demonstration.
- Attendance terminal kiosk mode.
- Hybrid sync prototype.
- Signed release packaging with SBOM.
