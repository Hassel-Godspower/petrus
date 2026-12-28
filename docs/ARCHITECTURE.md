# PETRUS foundation architecture

```text
Customer-owned server / private cloud / cloud account
  ├── Docker Compose runtime
  │   ├── PETRUS Control Plane (Next.js + TypeScript)
  │   └── PostgreSQL 16 (persistent customer-owned volume)
  ├── Customer-managed TLS ingress / firewall
  ├── Customer-managed backup destination
  └── Optional customer-operated OIDC identity provider (production gate)

Deployment Manager (offline CLI)
  ├── prerequisite and resource checks
  ├── environment configuration
  ├── image build / export / import
  ├── install / health / status
  └── backup / restore

Company Application Generator
  ├── company identity and brand
  ├── operating model
  ├── facilities and departments
  ├── capability registry
  ├── default role definitions
  └── versioned JSON manifest
```

Company configuration is persisted in the installation's database. Each customer's installation is isolated at the infrastructure boundary. Multi-company group installations require further authorization and PostgreSQL RLS work before production. The first release does not connect to industrial control networks.
