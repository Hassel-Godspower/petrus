# PETRUS Organizational Authorization & Scope

## Phase K foundation

This phase begins enforcement beyond role visibility. Portal sessions now carry the employee's department and facility scope. Workforce list and create operations apply that scope on the server; ordinary users without an assigned organizational scope cannot enumerate or create other employees. Company-wide workforce administration is reserved for the company administrator or an explicit `workforce:admin` / wildcard grant.

Employee creation validates that referenced department and facility records belong to the same institution. The institution detail endpoint now requires installation-level developer authentication or a valid same-institution portal session with institution read/manage permission.

## Scope policy

- Every portal session is already bound to one company and one installation.
- A company administrator or explicit workforce administrator can administer institution-wide workforce records.
- Other workforce users are restricted to their assigned department and facility; if no organizational scope is assigned, list access is self-only and employee creation is denied.
- A user may always match their own employee record in the pure scope policy, but API permissions remain independently required.
- Scope checks are server-side; hiding controls in the UI is not authorization.

## Known limitations / next hardening

This is an incremental enforcement foundation, not a complete authorization certification. Facility/department scoping must still be applied to attendance, cases, workflow, document, reporting and every other resource route. Supervisor-to-team relationships, delegated multi-facility assignments, row-level security policies, privileged-role grant policy and comprehensive hostile cross-company tests remain open. Installation-admin developer authentication remains a trusted break-glass/operator path and must be tightly controlled in production.

## Verification

Run `pnpm test:access`, `pnpm typecheck`, and `pnpm build`. Test with two institutions and users in different departments/facilities before production rollout.
