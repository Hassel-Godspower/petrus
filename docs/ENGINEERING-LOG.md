# PETRUS Engineering Log

## Phase H — Isolated Vercel Experience Centre
- Added a standalone Next.js application under apps/experience-centre, with no database or control-plane dependency.
- Added public product landing content, synthetic executive dashboard and navigable workforce, SOP/compliance and facilities demonstration views.
- Added guided tour and customer deployment enquiry links.
- Clearly labels all demonstration metrics and records as fictional/synthetic.
- Added security response headers and Vercel project-root deployment guidance.
- Documented separation from customer-owned production installations.
- No Vercel project, domain, DNS or public deployment was created; deployment still requires authorized Vercel project configuration.


## Phase I — Interactive operational demonstration
- Added a typed synthetic task lifecycle for employee submission and supervisor approval, return for correction, or rejection.
- Task records retain the exact SOP identifier and version assigned; workflow actions do not rewrite the SOP reference.
- Added role-switched employee, supervisor and manager experiences to the isolated Experience Centre.
- Added evidence-required submission, supervisor rationale for returns/rejections, department KPI summaries, and resettable in-browser demo state.
- KPI compliance counts only supervisor-verified tasks; pending, returned and rejected tasks are excluded.
- Added Vitest coverage for required evidence, permitted transitions, supervisor decision rationale, verified-only KPI calculation and SOP version retention.
- Simulation uses synthetic text evidence only; no file uploads, customer database, production API or external integration is connected.
