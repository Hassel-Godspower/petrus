# PETRUS Identity & OIDC / Keycloak

Status: Phase G delivers a feature-flagged OIDC Authorization Code + PKCE employee sign-in path.
Product rule: identity is customer-operated. HighValue does not host customer IdPs or hold production credentials.

## Implemented in Phase G
- Customer-operated OIDC discovery using the maintained `openid-client` library.
- Authorization Code flow with PKCE S256, random state and nonce.
- Five-minute, one-time server-side authorization transactions. The state value is stored only as a SHA-256 hash; PKCE verifier and nonce stay in the customer database.
- OIDC library validates the authorization response and ID token against provider metadata/JWKS, including issuer, audience, expiry, state, nonce and PKCE.
- Only pre-provisioned users mapped by `company_id + external_issuer + external_subject` can sign in.
- No automatic account linking by email and no role/permission mapping from IdP claims.
- Successful authentication creates the existing hashed, HttpOnly PETRUS portal session and device record.
- Local employee credential login remains available for customer-approved break-glass use.
- OIDC is enabled only when `PETRUS_OIDC_ENABLED=true` and all validated settings are present.

## Environment
```env
PETRUS_OIDC_ENABLED=false
PETRUS_OIDC_ISSUER=https://keycloak.customer.example/realms/petrus
PETRUS_OIDC_CLIENT_ID=petrus-control-plane
PETRUS_OIDC_CLIENT_SECRET=customer-secret-store
PETRUS_OIDC_REDIRECT_URI=https://petrus.customer.example/api/auth/oidc/callback
PETRUS_OIDC_SCOPES=openid profile email
```
Register the exact redirect URI with the customer IdP. Never commit real secrets. The configured issuer and redirect URI must use HTTPS in production.

## Provisioning identities
An administrator must create the PETRUS user and associate it with an active employee in the correct company, then set the exact issuer and subject from a trusted IdP provisioning process. The system does not link based on email. Example SQL is intentionally not provided as a substitute for a controlled admin workflow; a dedicated audited identity-provisioning UI/API remains outstanding.

## Routes
- `GET /api/auth/oidc/status`: non-secret configuration readiness.
- `GET /api/auth/oidc/start/:companySlug`: begins authorization.
- `GET /api/auth/oidc/callback`: consumes one-time transaction and creates PETRUS session.

## Security boundaries and remaining acceptance gates
- OIDC only authenticates a pre-existing company user; PETRUS roles and permissions remain in customer database.
- IdP tokens are not stored in PETRUS sessions or returned to browsers.
- A customer-local break-glass login remains available if the IdP is down or the installation is offline.
- Configure provider-side redirect URI allowlists, MFA and account lifecycle policies.
- Add an administrator-controlled identity-linking/provisioning workflow before broad production rollout.
- Add automated integration tests against a disposable Keycloak instance for replay, wrong issuer/audience, expired token, nonce mismatch, unknown subject and cross-company isolation.
- Add login throttling and explicit security-event monitoring.
- No enterprise certification or production identity assurance is claimed by this implementation.

## Operator checks
1. Apply migrations through 0009.
2. Keep OIDC disabled; status reports authentication inactive and local sign-in remains.
3. Configure a test customer IdP and exact callback URI; enable the feature flag.
4. Pre-provision one test user with exact issuer/subject mapping and active employee association.
5. Verify mapped user can sign in and receives a PETRUS session cookie.
6. Verify an unmapped user is denied, and no email-based account linking occurs.
7. Verify local break-glass sign-in still works when IdP is unavailable.
8. Confirm response bodies, logs and browser storage do not contain client secret, ID token or access token.

Phase G does not make the entire identity system enterprise-certified or complete. Full admin provisioning UX, automated hostile-case integration suite, MFA policy verification and broader route authorization review remain required.
