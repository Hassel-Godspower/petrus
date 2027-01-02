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

## Session 2 — Identity & Attendance Foundation (2026-12-29)

### Completed
- Employee management API: `GET/POST /api/employees`
- Attendance API: `GET/POST /api/attendance` (check-in, check-out, supervisor correction, duplicate prevention)
- Zod schemas: `lib/employee.ts`, `lib/attendance.ts`
- Kiosk terminal UI: `/kiosk` (restricted employee registration surface)
- Home page updated with Attendance Terminal tile and v0.1.1 branding
- Health endpoint enriched (version, installationId, capabilities)

### Design notes
- Duplicate registration blocked within 60 seconds for the same employee + event type.
- Supervisor corrections require `correctedBy` + mandatory notes; recorded as `event_type=correction`.
- Kiosk has no management settings; employees identify by employee number only (badge/PIN/biometric integration points reserved).
- All workforce actions write audit events.

### Files added this session
- `apps/control-plane/src/lib/employee.ts`
- `apps/control-plane/src/lib/attendance.ts`
- `apps/control-plane/src/app/api/employees/route.ts`
- `apps/control-plane/src/app/api/attendance/route.ts`
- `apps/control-plane/src/app/kiosk/page.tsx`

### Files updated this session
- `apps/control-plane/src/app/page.tsx`
- `apps/control-plane/src/app/api/health/route.ts`
- `docs/ENGINEERING-LOG.md`

### Next
1. Generate `pnpm-lock.yaml` on a machine with ≥4 GiB RAM and verify `pnpm typecheck && pnpm build`.
2. Apply migrations and smoke-test: create company → create employees → kiosk check-in/out.
3. Employee list UI under control plane (management view of attendance + workforce).
4. Keycloak / OIDC scaffold design.
5. Workflow engine evaluation.

## Session 3 — Workforce UI + Identity & Workflow Design (2026-12-29)

### Completed
- Management workforce UI at `/workforce` (employee list + create form + attendance report)
- Home page tile for Workforce
- Identity / OIDC / Keycloak scaffold design: `docs/IDENTITY-OIDC.md`
- Workflow engine evaluation (Temporal recommended): `docs/WORKFLOW-ENGINE-EVALUATION.md`

### Design decisions recorded
- **Identity:** Customer-operated Keycloak (or any OIDC IdP); phased replacement of dev token; kiosk uses device + employee number, not full IdP login per field worker.
- **Workflow:** Temporal as primary durable engine (MIT, TS SDK, versioning); Flowable optional later for visual BPMN; do not embed n8n.

### Files added
- `apps/control-plane/src/app/workforce/page.tsx`
- `docs/IDENTITY-OIDC.md`
- `docs/WORKFLOW-ENGINE-EVALUATION.md`

### Files updated
- `apps/control-plane/src/app/page.tsx`
- `docs/ENGINEERING-LOG.md`

### Next
1. Lockfile + typecheck/build on adequate RAM host
2. Migration 0003: cases / case_events for workflow foundation
3. OIDC Phase A–B (config + callback routes) when identity work is prioritised
4. Temporal worker package when workflow implementation starts

## Session 4 — Workflow engine integration scaffold (2026-12-30)

### Completed
- Migration 0003: cases, case_events, workflow_definitions
- @petrus/workflows package: Temporal worker, complaint workflow, activities, client
- POST/GET /api/cases (starts complaint workflow when Temporal available)
- docker-compose.workflows.yml profiles: temporal, flowable, activepieces, nodered, langflow
- Deployment configs + READMEs for each optional engine
- THIRD-PARTY-WORKFLOWS.md register
- .env.example workflow variables

### Policy
- Upstream engines consumed as images/deps — not full source trees vendored
- Activepieces CE only (MIT); ee/ excluded
- Temporal is primary durable approval path


## Session 6 — Institutional application portal + local employee access (2027-01-02)

### Implemented in this release
- CREATE APPLICATION provisioning response with institution-specific staff portal URL and downloadable app configuration.
- Customer-controlled access modes: local, optional gateway routing, and customer custom domain.
- Institutional portal page with branded sign-in and app configuration link.
- Local first-administrator bootstrap endpoint, password hashing helpers, employee login, session token hashing, and device registration foundation.
- Database migrations 0004 (institutional application) and 0005 (portal credentials and devices).
- Application Studio and Workflow Studio package scaffolds plus open-source engineering register.

### Security and release caveats
- Local portal authentication is an initial offline-capable foundation, not a complete production IAM system.
- Production acceptance still requires customer-operated OIDC/MFA, secure cookie/session handling, session revocation endpoints, login throttling, password-change UX, and authorization checks on every protected API.
- Validate the migration sequence and run the full typecheck/build and end-to-end provisioning/login tests before a production release.


## Session 7 — Production image distribution (Phase A) (2027-01-02)

### Shipped
- Added a customer production Compose profile that deploys a version-pinned GHCR image only.
- Added a one-shot migration service; application startup waits for successful migrations.
- Added a tag-triggered GitHub Actions workflow to build and publish PETRUS images to GHCR.
- Enabled build provenance and SBOM attestations on published images.
- Included SQL migrations and the migration runner in the runtime image so the one-shot migration service can execute.
- Updated the deployment manager to use the production Compose profile and pull published images instead of building customer deployments.
- Added a customer installation smoke-test runbook covering health, CREATE APPLICATION, portal bootstrap/login, and migration idempotency.

### Acceptance boundary
- Release publishing is configured but has not been exercised by pushing a version tag.
- The image has not been built or smoke-tested in this environment; run the GitHub Actions release workflow before distributing a customer installer.
- Phase B portal session hardening remains outstanding.


## Session 8 — Portal session hardening (Phase B) (2027-01-02)

### Shipped
- Replaced browser sessionStorage bearer-token persistence with an HttpOnly, SameSite=Lax session cookie; Secure is enabled in production.
- Added server-side portal session resolution against the customer database, including expiry, revocation, employee status, device status, company slug, and installation scope checks.
- Added session introspection and logout endpoints.
- Added employee-owned device revocation endpoint; revoking a device also revokes all sessions for that device.
- Added permission checks to workforce employee and attendance APIs. Portal access is restricted to the authenticated employee's company and role permissions; the development setup token remains a controlled alternative.
- Assigned the first bootstrap administrator the seeded company_admin role and added a migration backfill for the earliest existing credential per company.
- Made development/setup-token authentication fail closed in production when the token is not configured.
- Added security audit events for successful login, failed login, logout, and device revocation.

### Acceptance boundary
- This phase does not implement OIDC/MFA, login rate limiting, password-change UX, or a complete RBAC policy engine.
- The existing kiosk flow remains a separate integration boundary and needs its own device-authentication design.
- Run migration 0006 and verify all session and permission paths with a disposable institution before production use.


## Session 9 — Gateway contracts (Phase C) (2027-01-02)

### Shipped
- Confirmed the existing company schema and API validation already support the explicit access modes `local`, `gateway`, and `custom_domain`; no database migration was needed.
- Added a Hosting & Domain section to the institution detail view showing saved access mode, public base URL, gateway slug, custom domain, and staff portal path.
- Added mode-specific operator guidance and clear verification boundaries: saved configuration is not proof of DNS, TLS, tunnel, or origin health.
- Corrected provisioning so a gateway slug is generated only in gateway mode. Local and custom-domain installations no longer imply a HighValue gateway route.
- Added validation requiring a customer domain when `custom_domain` mode is selected.
- Documented the optional gateway front-door contract, future `{slug}.petrus.highvaluesolutions.net` convention, customer-owned origin, DNS/TLS responsibilities, security boundaries, and local-mode independence.

### Acceptance boundary
- No live Cloudflare tunnel, DNS record, certificate, gateway worker, or external route was provisioned or tested; no credentials were available and no connectivity is fabricated.
- The Hosting & Domain panel is a configuration/status view. Secure in-product editing and live route health checks remain future work.


## Session 10 — Installer wizard polish (Phase D) (2027-01-02)

### Shipped
- Reworked Create Institutional Application into a three-step wizard: Institution, Access & Modules, and Review & Create.
- Added client-side step validation for required institution/facility values, facility code format, public URL syntax, custom-domain requirement, and module selection.
- Added a review screen before provisioning and a success screen with a copyable employee portal URL and application configuration link.
- Added explicit messaging that gateway/custom-domain routing still requires operator DNS, TLS, and ingress verification; local mode remains independent.
- Improved API boundary handling for malformed JSON, Zod validation failures, duplicate identifiers, database connection errors, and generic provisioning failures.
- Preserved transactional provisioning so an unsuccessful transaction does not commit partial institution records.
- Added `docs/INSTALLER-WIZARD.md` with operator sequence, recovery behaviour, security boundaries, and acceptance smoke tests.

### Acceptance boundary
- The wizard does not install Docker, configure the host, provision TLS, create DNS/tunnels, or configure OIDC/MFA.
- The first-administrator bootstrap remains a separate documented portal step after CREATE APPLICATION.
- Full browser E2E and disposable PostgreSQL transaction tests remain required before production release.


## Session 11 — Workflow Studio thin vertical (Phase E) (2027-01-02)

### Shipped
- Added migration 0007 to extend the existing company-scoped workflow definition table with descriptions, creator attribution, publication timestamps, lifecycle statuses, and an explicit company/key/version uniqueness index.
- Added a versioned Zod definition contract for manual/event/schedule triggers, task/approval/evidence/notification steps, role/department assignment, SOP key/version references, evidence requirements, transitions, and KPI event hooks.
- Added company-scoped workflow definition list/create APIs and draft save/publish/archive lifecycle API.
- Added portal-session authorization for company administrators and users with workflow:manage; setup-token access remains available for controlled installation administration.
- Added audit events for workflow definition creation, saving, publishing, and archiving.
- Added a basic Workflow Studio page for selecting an institution, creating JSON-backed drafts, viewing versions, and publishing drafts.
- Documented lifecycle, isolation, SOP/KPI compatibility, and acceptance checks in docs/WORKFLOW-DEFINITIONS.md.

### Acceptance boundary
- Publishing a definition does not start a Temporal workflow. Arbitrary JSON-to-Temporal mapping, schedule/event dispatch, and runtime execution adapters are not implemented.
- SOP document management, employee task instances, supervisor verification records, evidence storage, and KPI calculation remain future workforce implementation work.
- No live PostgreSQL migration, browser E2E, cross-company penetration test, or Temporal integration test was run in this phase.
- Published and archived definition versions are immutable through these APIs; a new version must be created for changes.
