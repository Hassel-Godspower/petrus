# PETRUS

**Standalone enterprise software for oil & gas companies.** This repository starts with the two platform foundations: the customer-controlled Deployment Manager and the Company Application Generator. Industry modules are intentionally extension points, not implemented prematurely.

## What is included

- Next.js + TypeScript control plane UI and API.
- Company generator: validates company identity, deployment profile, operating model, facilities, departments, roles and selected module capabilities; persists configuration in PostgreSQL and emits a portable company manifest.
- Deployment Manager CLI: prerequisite checks, environment generation, online/offline image loading, startup, health checks, backup and restore.
- PostgreSQL schema with installation/company boundaries and audit events.
- Docker Compose runtime for the application and PostgreSQL.
- Offline image bundle workflow and an egress-denial verification script.
- Ed25519 signed offline licence verification utility (public key only in runtime; private signing key remains with HighValue release operations).

## Requirements

- Docker Engine + Docker Compose v2
- Node.js 22+ and pnpm 9+ for development
- Linux x86_64 or arm64 recommended for the first installer target

## Development

```bash
cp .env.example .env
corepack enable
pnpm install
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000. The app needs PostgreSQL; `docker compose up -d db` starts it.

## Customer deployment (online)

```bash
cp .env.example .env
# Set strong secrets and customer-specific values in .env
./deployment/petrus install
```

## Customer deployment (offline)

On an internet-connected build machine, build and export the exact release images:

```bash
./deployment/petrus build-images
./deployment/petrus export-images ./release-images.tar
```

Transfer the release package and image archive to the customer's server, then:

```bash
./deployment/petrus import-images ./release-images.tar
./deployment/petrus install --offline
```

The offline install path does not pull images or contact HighValue infrastructure. The customer must supply the release package and image archive through an approved transfer process.

## Company application generation

Use **Company Setup** in the UI, or POST JSON to `/api/companies`. The generator creates a company configuration in the local installation. It does not create a HighValue-hosted tenant or transmit company data externally. The company manifest can be exported from `/api/companies/:id/manifest`.

## Security baseline

- No vendor account, remote support tunnel, mandatory telemetry or vendor data sync.
- The default Docker network is internal and blocks container outbound network access. Bind the application to the customer's network; terminate TLS at a customer-controlled reverse proxy in production. If customer-authorized integrations are added later, expose them through a separately controlled integration gateway and explicit egress policy.
- Change all example secrets before deployment. Protect `.env` and backups.
- Use customer-controlled backup destinations and identity policies.
- The starter authentication boundary is deliberately marked **development-only**. Before production workforce use, integrate a locally operated OIDC provider (e.g. customer-managed Keycloak), enforce MFA and complete the threat-model/security acceptance work in `docs/SECURITY.md`.
- The app does not connect to OT/SCADA networks. Industrial connectivity will be introduced later through a segregated integration gateway.

## Important scope statement

This is a working foundation and pilot starter, not a certified safety-critical or production-ready industrial control system. It must not be used to control wells, pipelines, refineries, PLCs, DCS or safety instrumented systems. Complete security review, operational validation, backup/restore drills and customer acceptance before production deployment.
