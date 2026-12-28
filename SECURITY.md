# Security and deployment boundary

## Trust boundary

Each customer installation is an independent deployment on infrastructure controlled by that customer. PETRUS does not require a HighValue identity provider, shared database, support tunnel, telemetry endpoint or synchronization service.

## Current implementation status

- Company configuration is stored in the customer's PostgreSQL database.
- The first release UI has no employee login or production identity system. Do not expose it to the public internet until OIDC, MFA, rate limiting, secure session management and role enforcement are implemented and tested.
- Docker Compose is a starter deployment profile, not a hardened production topology. Place the app behind customer-managed TLS ingress and restrict administrative network access.
- `verify-no-egress.sh` demonstrates a network-isolated test, but the customer must enforce egress restrictions at host/firewall/network level and repeat tests on the deployed environment.
- The license utility verifies a signed payload using a configured public key. The signing private key must never ship in this repository or customer installation.

## Required before production

1. Threat model and independent penetration test.
2. OIDC integration with customer-operated identity provider; MFA for privileged users.
3. RBAC/ABAC enforcement on every API and database access path.
4. TLS, secrets management, encryption-at-rest and key rotation.
5. PostgreSQL least-privilege roles and tested tenant isolation policies.
6. Backup encryption, immutable/offline backup option, restore drills and documented RPO/RTO.
7. Signed container images, release attestations, SBOM and vulnerability scanning.
8. OT network segmentation; no direct control-plane path to PLC/DCS/SIS.
9. Audit log integrity and retention controls.
10. Customer acceptance and applicable regulatory/security review.
