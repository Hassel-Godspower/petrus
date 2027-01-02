# PETRUS Identity & OIDC / Keycloak

Status: phased implementation. Phase F delivers configuration and identity mapping only.
Product rule: identity is customer-operated. HighValue does not host customer IdPs or hold production credentials.

## Goals
- Support customer-operated OIDC 1.0 providers (Keycloak preferred for self-hosted and air-gapped customers).
- Map IdP subjects to PETRUS users and optional employees.
- Enforce company-scoped PETRUS role permissions on protected routes.
- Keep MFA, password policy, account lifecycle and IdP session policy under customer control.
- Preserve offline-capable local bootstrap until OIDC login is fully implemented and explicitly activated.

## Phase F implementation boundary
- PETRUS_OIDC_ENABLED defaults to false.
- Strict configuration checks cover issuer, client ID, confidential client secret, redirect URI and scopes.
- Production issuer and redirect URI must use HTTPS. HTTP localhost is allowed only outside production.
- GET /api/auth/oidc/status reports non-secret readiness.
- users.external_issuer plus users.external_subject form the external identity mapping.

OIDC is NOT an active login method in this phase. The readiness endpoint always reports authenticationActive=false. Existing local employee login, portal sessions and setup authentication are unchanged. Do not advertise SSO as enabled until authorization-code flow, token validation, account linking and route authorization are complete.

## Recommended deployment
Customer network/private cloud contains the customer-operated Keycloak (or other OIDC IdP) and PETRUS control plane. Future flow uses Authorization Code + PKCE, discovery/JWKS validation, issuer/subject mapping, and the existing hardened HttpOnly PETRUS session model. No HighValue-hosted identity service is required.

## Environment
PETRUS_OIDC_ENABLED=false
PETRUS_OIDC_ISSUER=https://keycloak.customer.local/realms/petrus
PETRUS_OIDC_CLIENT_ID=petrus-control-plane
PETRUS_OIDC_CLIENT_SECRET=customer-secret-store
PETRUS_OIDC_REDIRECT_URI=https://petrus.customer.local/api/auth/callback
PETRUS_OIDC_SCOPES=openid profile email

Setting the flag to true enables configuration validation only. Never commit real secrets.

## Identity mapping contract
The identity tuple is company_id + external_issuer + external_subject (OIDC sub). Subject is only unique within an issuer. The database prevents duplicate mapping of the same issuer/subject within one company while allowing multiple customer IdPs. Existing local users and portal credentials are unchanged by migration 0008.

## Security gates before activation
- Authorization Code + PKCE, state and nonce validation.
- Validate signature against customer issuer JWKS; exact issuer, audience, expiry, nonce and authorized-party claims.
- Never trust request-supplied issuer URLs; use customer configuration.
- Protect callback against login CSRF and replay with one-time state/nonce and short TTL.
- Keep tokens and client secret server-side; never expose secrets to browsers.
- Link accounts only through an explicit verified policy; never silently link by email alone.
- Map identities to approved company users and PETRUS roles; IdP claims must not grant arbitrary permissions.
- Audit login success/failure, logout, account linking, role changes and permission denials.
- Enforce privileged MFA in the customer IdP.
- Retain customer-local break-glass access until outage and offline tests pass.
- Every API route must enforce authorization; UI hiding is not a security boundary.

## Future sequence
1. Configuration and issuer-aware database mapping (this phase).
2. Discovery/JWKS validation and cryptographic tests.
3. Authorization Code + PKCE login, callback, state/nonce and logout.
4. Explicit user provisioning/linking and company role mapping.
5. Route authorization inventory and migration from setup token.
6. Customer Keycloak templates and offline acceptance.
7. Restricted kiosk device identity as a separate flow.

## Operator checks
1. Apply migration 0008.
2. Keep OIDC disabled; status should report disabled and authentication inactive.
3. Enable without credentials; status should report missing variable names only.
4. Supply test values; status should report configured while authenticationActive remains false.
5. Confirm response never contains clientSecret.
6. Confirm existing local employee login and portal logout remain functional.

No live IdP, discovery, token exchange, MFA or SSO login is exercised in this phase.
