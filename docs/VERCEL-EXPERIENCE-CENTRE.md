# PETRUS Experience Centre — Vercel deployment

## Architecture boundary
The Experience Centre is a separate Next.js application at `apps/experience-centre`. It has no database package, no customer runtime API calls, no customer credentials, and no access to control-plane routes. Demonstration records are synthetic and interactive state exists only in browser memory. Deploy this application as a separate Vercel project.

The customer control plane remains at `apps/control-plane`; production installations remain customer-owned. Do not deploy the control-plane application as the public demo.

## Vercel project
- Project: `petrus-experience-centre`
- Root Directory: `apps/experience-centre`
- Framework: Next.js
- Production URL: `https://petrus-experience-centre.vercel.app`
- No environment variables are required.
- The project is separate from customer production deployments.

## Role preview
The interactive operational preview offers nine synthetic role workspaces: CEO, executive, department manager, supervisor, employee, HR manager, HSE officer, finance officer and IT administrator. Switching roles changes the sample dashboard, work queues, reporting and responsibilities. Employee/supervisor views can exercise the task lifecycle; executive and manager views show consolidated or department-level sample reporting.

This switcher is for product demonstration only. It does not authenticate visitors or enforce production access. Real PETRUS permissions are enforced by the customer's server and database.

## Mobile experience
The Experience Centre uses responsive layout rules for the hero, header, demo navigation, role picker, task workspace and tables. Touch controls have minimum target sizing; data tables scroll within their own containers rather than forcing the whole page wider. Validate on actual iOS and Android browsers before release.

## Security and content
- No production database or customer credentials are configured.
- All institution, employee, facility, task and KPI records are fictional and labelled demo/synthetic.
- No public control-plane admin pages or API routes are included.
- Contact actions use mailto links; no lead form or external CRM integration is configured.
- Interactive state is client-side only and resets on reload or with Reset demo.

## Acceptance checklist
- [x] Vercel project root is `apps/experience-centre`.
- [x] Public build previously deployed successfully.
- [x] Synthetic records and demo boundary are labelled.
- [x] No customer database, production credentials or control-plane APIs are connected.
- [x] Nine role previews have distinct sample workspaces.
- [x] Responsive layout rules cover mobile and desktop breakpoints.
- [ ] Review current responsive layout on real Android and iOS devices.
- [ ] Exercise all role navigation and task transitions in the deployed browser.
- [ ] Confirm the latest role-preview commit is live at the production alias.
- [ ] Configure a branded demo hostname only after DNS approval.

## Deployment note
Vercel production deploys are tied to the main branch. Check current deployment quota, deployment status and the production alias after each release. Vercel hosts only the public product showcase; it is not the customer PETRUS system of record.
