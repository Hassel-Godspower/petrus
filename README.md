# PETRUS

**Standalone enterprise software for oil & gas companies.**

PETRUS is a customer-controlled institutional operating system. Customer production installations own their identity, database, files, audit records and integrations.

## Repository applications
- `apps/control-plane`: customer installation and company application management control plane.
- `apps/experience-centre`: isolated public product showcase using synthetic demonstration data. Deploy this application independently to Vercel; never use it as a customer production runtime.

## Requirements
- Node.js 22+
- pnpm 9+
- Docker Engine + Docker Compose v2 for local/customer runtime

## Development
```bash
corepack enable
pnpm install
pnpm dev
```

## Experience Centre (public demo)
Run locally:
```bash
pnpm --filter @petrus/experience-centre dev
```
Open http://localhost:3000. It uses synthetic data and has no customer database connection.

Vercel deployment instructions: [docs/VERCEL-EXPERIENCE-CENTRE.md](docs/VERCEL-EXPERIENCE-CENTRE.md). Set Vercel Root Directory to `apps/experience-centre`. Do not deploy `apps/control-plane` as the public demo.

## Customer deployment
Customer production runtime remains on customer-controlled on-premises or private-cloud infrastructure. Follow the deployment scripts and customer operations documentation in this repository. Do not configure production customer DATABASE_URL or secrets in the public Experience Centre project.

## Scope and safety
The Experience Centre is a product demonstration, not a live operating system or control room. All displayed organisations, people, facilities, tasks and metrics are synthetic. PETRUS is not a replacement for SCADA, DCS, PLC or safety-instrumented systems.
