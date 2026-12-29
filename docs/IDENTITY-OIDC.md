# PETRUS Identity & OIDC / Keycloak Scaffold Design

**Status:** Design (not production-implemented)  
**Version:** 0.1.1  
**Product rule:** Identity is customer-operated. HighValue does not host customer IdPs or hold production credentials.

---

## 1. Goals

- Replace the development-only `PETRUS_DEV_API_TOKEN` guard with real authentication.
- Support enterprise SSO (OIDC / SAML via Keycloak or any standards-compliant IdP).
- Map IdP subjects to PETRUS `users` and optional `employees`.
- Enforce RBAC from `company_roles.permissions` on every API and UI route.
- Keep MFA, password policy, and session policy under customer control.

---

## 2. Recommended deployment model

```text
Customer network / private cloud
├── Keycloak (or Entra ID / Okta / other OIDC IdP)
│   ├── Realm per PETRUS installation (or one realm with company groups)
│   ├── Clients: petrus-control-plane (confidential), petrus-kiosk (public, restricted)
│   └── MFA policies, password policy, federation to corporate AD if required
└── PETRUS control plane
    ├── OIDC client (authorization code + PKCE for browser)
    ├── Token validation (JWKS)
    ├── users.external_subject ← IdP `sub`
    └── Session store (sessions table or short-lived JWT + refresh)
```

Keycloak is preferred for self-hosted, air-gapped, and offline-capable customers. Any OIDC 1.0 provider is acceptable.

---

## 3. Integration points in the current codebase

| Component | Current state | Target |
|-----------|---------------|--------|
| `lib/auth.ts` | Dev token only | Validate OIDC access token / session cookie |
| `users` table | Exists (migration 0002) | Populate on first login; store `external_subject` |
| `sessions` table | Exists | Optional server-side session or refresh tracking |
| `company_roles` | Seeded on company create | Source of RBAC claims / local role binding |
| API routes | `requireDevAuth` | `requireAuth` + `requirePermission(...)` |
| Kiosk | Open UI | Device registration + optional kiosk client + short-lived session |

---

## 4. Authentication flows

### 4.1 Browser (control plane / management)

1. User hits a protected route.
2. Middleware redirects to IdP authorize endpoint (OIDC authorization code + PKCE).
3. Callback exchanges code for tokens; validates `iss`, `aud`, `exp`, signature via JWKS.
4. Upsert `users` by `(companyId, external_subject)` or installation-level admin bootstrap.
5. Issue PETRUS session cookie (HttpOnly, Secure, SameSite=Lax) or rely on access token with short TTL.
6. Attach role permissions to the request context.

### 4.2 Kiosk terminal

- Preferred: registered device credential + employee identification (badge/PIN).
- Kiosk client uses a restricted OIDC client or a device grant; no management scopes.
- Employee identity is resolved via `employees.employee_number` (or future badge mapping), not by giving every field worker a full IdP login on the kiosk.

### 4.3 Service / integration accounts

- Client-credentials grant for approved adapters only.
- Scoped to integration permissions; never full admin.

---

## 5. Environment configuration (proposed)

```bash
# OIDC (production)
PETRUS_OIDC_ISSUER=https://keycloak.customer.local/realms/petrus
PETRUS_OIDC_CLIENT_ID=petrus-control-plane
PETRUS_OIDC_CLIENT_SECRET=...          # from customer secret store
PETRUS_OIDC_REDIRECT_URI=https://petrus.customer.local/api/auth/callback
PETRUS_OIDC_SCOPES=openid profile email

# Bootstrap
PETRUS_BOOTSTRAP_ADMIN_SUBJECT=          # optional first admin sub claim

# Development fallback (never production)
PETRUS_DEV_API_TOKEN=
```

Secrets remain in customer-controlled storage (`.env`, Vault, sealed secrets). Signing private keys never ship in the PETRUS application image.

---

## 6. Implementation phases

| Phase | Deliverable |
|-------|-------------|
| A | Config schema + JWKS fetch + token validation library |
| B | `/api/auth/login`, `/api/auth/callback`, `/api/auth/logout` |
| C | Next.js middleware protecting `/companies`, `/workforce`, APIs |
| D | Map roles → permissions; `requirePermission` helper |
| E | Keycloak realm export template + installation guide |
| F | Kiosk device registration + restricted client |
| G | Remove reliance on `PETRUS_DEV_API_TOKEN` for any non-dev profile |

---

## 7. Security requirements (non-negotiable)

- No mandatory HighValue-hosted identity.
- MFA for privileged roles (enforced in IdP policy).
- Short-lived access tokens; refresh rotation.
- Audit `login`, `logout`, `permission_denied`, `role_change`.
- TLS everywhere in production; terminate at customer reverse proxy.
- Do not store IdP passwords in PETRUS.

---

## 8. Keycloak realm starter (outline)

- Realm: `petrus`
- Client `petrus-control-plane`: confidential, standard flow, PKCE
- Client `petrus-kiosk`: public or confidential device, limited scopes
- Roles: `company_admin`, `management`, `hr_manager`, `facility_manager`, `employee`, `auditor` (mirror seeded `company_roles`)
- Optional: group-per-company if one Keycloak serves multiple subsidiaries inside one installation

A concrete realm JSON export will be added under `deployment/keycloak/` in a later change once Phase A–B land.

---

## 9. Acceptance criteria for “identity complete”

1. Unauthenticated access to management APIs returns 401.
2. Authenticated user without permission receives 403.
3. First login creates/links `users` row without manual password in PETRUS.
4. MFA enforced by IdP for admin roles.
5. Offline / air-gapped install works with customer-local Keycloak (no internet required after image import).
6. Dev token path remains available only when `NODE_ENV=development` and OIDC is unset.
