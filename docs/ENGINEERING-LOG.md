# PETRUS Engineering Log

## Phase G — Customer OIDC sign-in vertical
- Added customer-operated OIDC Authorization Code + PKCE using openid-client.
- Added one-time, five-minute server-side authorization transactions with hashed state, nonce and PKCE verifier.
- Added start and callback routes; callback accepts only pre-provisioned issuer/subject mappings within the selected company and installation.
- Successful sign-in creates the existing hashed HttpOnly portal session and device record; IdP tokens are not persisted.
- Portal session resolution now supports either active local credentials or an active, issuer-mapped OIDC user.
- Local employee login remains available as customer-controlled break-glass access.
- Added migration 0009 and operator/security documentation.
- Remaining: admin identity provisioning UI/API, automated Keycloak hostile-case tests, login throttling, route authorization inventory, live customer IdP and DB migration validation.
