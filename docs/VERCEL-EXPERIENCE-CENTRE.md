# PETRUS Experience Centre — Vercel deployment

## Architecture boundary
The Experience Centre is a separate Next.js application at `apps/experience-centre`. It has no database package, no customer runtime API calls, no customer credentials, and no access to the control-plane routes. Its demonstration records are hard-coded synthetic examples. Deploy this application as a separate Vercel project.

The customer control plane remains at `apps/control-plane` and production installations remain customer-owned. Do not deploy the control-plane application as the public demo.

## Create the Vercel project
1. Import `Hassel-Godspower/petrus` into Vercel.
2. Set **Root Directory** to `apps/experience-centre`.
3. Enable **Include source files outside of the Root Directory** / monorepo root files when Vercel presents this option. The app has no external workspace dependencies, but the repository package manager is pinned at the root.
4. Framework preset: Next.js.
5. Build command: `pnpm build` (or leave the detected Next.js default).
6. Install command: `pnpm install --no-frozen-lockfile` until a lockfile is committed.
7. No environment variables are required.
8. Deploy to the generated `*.vercel.app` domain, then add a branded demo subdomain after DNS is approved.

## Security and content
- No production database or customer credentials are configured.
- All company, employee, facility, task and KPI records are fictional and labelled sample/demo.
- No public control-plane admin pages or API routes are included in this project.
- Security response headers include nosniff, frame denial, strict referrer policy, restricted browser permissions and same-origin opener policy.
- Contact actions use a mailto link; no lead form or external CRM integration is configured.

## Acceptance checklist
- [ ] Vercel project root is exactly `apps/experience-centre`.
- [ ] Public build deploys successfully.
- [ ] Mobile and desktop layouts are reviewed.
- [ ] All demo figures are visibly identified as synthetic.
- [ ] No customer database, production credentials or control-plane APIs are connected.
- [ ] Public routes do not expose installation management.
- [ ] A branded demo hostname is configured only after DNS approval.

## Current status
Code and CI foundation only. No Vercel project, domain, DNS record or public deployment is created by this repository commit. Deployment requires an authorized Vercel project creation and domain decision.


## Phase I — Interactive operational simulation
The Experience Centre now includes a **Task & KPI simulation** view. Switch between Employee, Supervisor and Manager roles. Employees submit a completion record against the immutable SOP version attached to the task. Supervisors approve, return for correction or reject submissions; a reason is required for return/rejection. Manager reporting recalculates by department. Only supervisor-verified tasks count as compliant. Use **Reset demo** to restore the seeded fictional records.

This is deliberately a browser-only product demonstration. It is not the PETRUS production workflow engine, does not persist records to a server, does not upload evidence files, and does not contact customer systems. The demo uses text evidence placeholders only.

### Test
- `pnpm --filter @petrus/experience-centre typecheck`
- `pnpm test:demo`
- `pnpm build:demo`
