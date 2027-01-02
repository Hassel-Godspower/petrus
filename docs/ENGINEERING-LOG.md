# PETRUS Engineering Log

**Product:** PETRUS v0.1.0 → v0.1.1 foundation hardening  
**Owner:** HighValue Solutions  
**Date started:** 2026-12-29

## Session 12 — OIDC configuration and identity mapping foundation (Phase F) (2027-01-02)

### Shipped
- Added customer-operated OIDC configuration parsing with a disabled-by-default feature flag.
- Added required-setting checks and production HTTPS requirements for issuer and redirect URI.
- Added non-secret OIDC readiness endpoint at /api/auth/oidc/status; client secret is never returned.
- Added migration 0008 to store external issuer and enforce company + issuer + subject uniqueness.
- Updated OIDC implementation plan with activation gates, account-linking safeguards, customer-owned identity requirements, and offline recovery requirements.
- Preserved existing local employee login, portal session cookies, and controlled setup-token behaviour.

### Acceptance boundary
- OIDC authentication is not activated. The readiness endpoint explicitly reports authenticationActive=false.
- No discovery/JWKS retrieval, token validation, authorization-code callback, PKCE, state/nonce store, account linking, OIDC logout, MFA enforcement, or IdP outage test is implemented.
- No live customer database migration or IdP integration test was run.
- Customer must not set the flag expecting SSO login to work; it only enables configuration validation/status reporting in this phase.
