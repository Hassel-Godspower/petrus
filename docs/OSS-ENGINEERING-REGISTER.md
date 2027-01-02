# PETRUS Open-Source Engineering Register

Policy: study architectures; adopt npm packages under permissive licences; extract patterns into `@petrus/*` packages. Do not vendor entire application codebases into the monorepo.

| Project | Licence | PETRUS use | Action |
|---|---|---|---|
| Puck (`@puckeditor/core`) | MIT | Application Studio page/workspace JSON | Adopt as dependency when Studio UI is implemented |
| React Flow (`@xyflow/react`) | MIT | Workflow Studio visual editor | Adopt as dependency; definitions execute on Temporal |
| Refine (`@refinedev/core`) | MIT | Data-provider and ACL patterns | Study/selective |
| Appsmith | Apache-2.0 | Architecture study | Study only; do not vendor |
| GrapesJS | BSD-3-Clause | Optional portal HTML templates | Defer; prefer controlled React + Puck |
| Temporal | MIT | Durable workflow runtime | Keep |
| OpenHands / Aider | MIT / Apache-2.0 | HighValue engineering agents only | Exclude from customer runtime |
| LangGraph | MIT | Future customer-controlled operational AI | Later phase |

## Separation rule

- Workflow Studio is the visual editor; Temporal and case tables remain authoritative.
- Application Studio is the visual editor; portal configuration and the module registry in Postgres remain authoritative.
- Form Studio authors schemas; validated APIs and the database remain authoritative.

Customer operational data never lives in HighValue Cloudflare or an editor's local-only store as the system of record.

## Notices

When shipping Puck or React Flow, retain their MIT copyright notices in `THIRD-PARTY-NOTICES.md` within the release artifact.
