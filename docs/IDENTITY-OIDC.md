# PETRUS Identity & OIDC / Keycloak

Status: Feature-flagged customer-operated OIDC Authorization Code + PKCE sign-in is implemented. It is not enabled by default and has not been certified or validated against a live customer IdP/database.

## Product rule
Identity is customer-operated. HighValue does not host customer identity providers or hold customer production credentials. PETRUS stores its own company-scoped roles and permissions; IdP claims never grant PETRUS permissions.

## Implemented
- OIDC discovery and Authorization Code flow using maintained `openid-client`.
- PKCE S256, random state and nonce, and one-time five-minute server-side transactions.
- Browser binding: a random HttpOnly, SameSite=Lax cookie is created at sign-in initiation; its SHA-256 hash is bound to each transaction. The callback requires the same browser cookie as well as the state value.
- State is stored as a SHA-256 hash. PKCE verifier and nonce remain server-side in the customer database.
- The OIDC client validates provider metadata/JWKS, issuer, audience, expiry, state, nonce and PKCE. If the provider returns an authorization-response `iss` parameter, PETRUS checks it against the configured issuer.
- Only active pre-provisioned identities mapped by `company_id + external_issuer + external_subject` can sign in.
- No email-based automatic account linking and no permission/role mapping from IdP claims.
- Successful authentication creates the existing hashed HttpOnly PETRUS portal session and device record.
- Local employee credentials remain available for customer-approved break-glass access.
- Feature flag defaults to disabled.

## Environment
```env
PETRUS_OIDC_ENABLED=false
PETRUS_OIDC_ISSUER=https://keycloak.customer.example/realms/petrus
PETRUS_OIDC_CLIENT_ID=petrus-control-plane
PETRUS_OIDC_CLIENT_SECRET=customer-secret-store
PETRUS_OIDC_REDIRECT_URI=https://petrus.customer.example/api/auth/oidc/callback
PETRUS_OIDC_SCOPES=openid profile email
```

Register the exact callback URI with the customer IdP. Production issuer and callback must use HTTPS. The callback path is fixed at `/api/auth/oidc/callback`; redirect URIs with query strings or fragments are rejected. Never commit real secrets.

## Routes
- `GET /api/auth/oidc/status`: non-secret configuration readiness.
- `GET /api/auth/oidc/start/:slug`: begins customer authorization.
- `GET /api/auth/oidc/callback`: consumes a one-time browser-bound transaction and creates the PETRUS session.

## Provisioning identities
An administrator must create the PETRUS user, associate it with an active employee in the correct company, and assign the exact issuer and subject from a trusted IdP provisioning process. Email is not an identity key. A dedicated audited identity-provisioning UI/API remains outstanding.

## Migrations
Apply migrations through `0010_oidc_browser_binding.sql`. Migration 0010 intentionally deletes pending OIDC authorization transactions before making the browser-binding hash mandatory; any login already in progress must be restarted.

## Security boundaries and remaining acceptance gates
- IdP authentication does not replace PETRUS authorization. Every API and data query must enforce company scope and PETRUS permissions.
- IdP tokens are not persisted in PETRUS sessions or returned to browsers.
- A customer-local break-glass login remains available for IdP outages and offline operation.
- Configure provider-side MFA, account lifecycle, exact redirect allowlists and session policy.
- Add an administrator-controlled identity-linking/provisioning workflow before broad production rollout.
- Run hostile-case integration tests against a disposable Keycloak instance: replay, missing/wrong browser binding, wrong issuer/audience, expired token, nonce mismatch, unknown subject and cross-company isolation.
- Add login throttling and explicit security-event monitoring.
- Review every management API route for authorization coverage; hiding a menu is not a security boundary.
- Provider-initiated/global logout and IdP session termination are not implemented; PETRUS local logout revokes its own session.
- No enterprise certification or production identity assurance is claimed.

## Operator checks
1. Apply migrations through 0010.
2. Keep OIDC disabled and confirm local/bootstrap authentication remains available.
3. Configure a test IdP and exact callback URI; keep real credentials in the customer's secret store.
4. Pre-provision one test identity with exact issuer/subject mapping and active employee association.
5. Confirm a mapped user signs in and receives only the existing PETRUS HttpOnly session cookie.
6. Confirm callback replay, wrong browser binding, unknown subject and cross-company mapping are rejected.
7. Confirm local break-glass sign-in remains available when the IdP is offline.
8. Confirm response bodies, logs and browser storage do not contain client secret, ID token or access token.
9. Verify status responses never expose client secrets.

## Test
From the repository root:
```bash
pnpm test:auth
pnpm typecheck
```
The automated configuration tests cover disabled-by-default behaviour, HTTPS, exact callback path and mandatory `openid` scope. They do not replace end-to-end provider/database security tests.
