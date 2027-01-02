# PETRUS Portal Session Security

**Status:** Phase B implementation baseline; requires deployment verification.

## Browser session

- Successful employee login issues a random 256-bit session token.
- The browser receives the token only as the `petrus_portal_session` cookie.
- The cookie is `HttpOnly`, `SameSite=Lax`, scoped to `/`, and marked `Secure` when `NODE_ENV=production`.
- The customer database stores only the SHA-256 token hash in `portal_sessions.token_hash`.
- Sessions expire after 12 hours. Logout revokes the current server-side session.
- No bearer token is returned in the login JSON response or stored in browser JavaScript storage.

## Session validation

`resolvePortalSession` validates the cookie against the customer-owned database and checks:

- token hash, expiry, and revocation state;
- active employee status;
- active device status, when a device is attached;
- institution portal enabled state;
- installation ID and requested company/slug scope.

The `/api/portal/[slug]/session` endpoint returns the authenticated employee, institution, role, permissions, and expiry without exposing the session token.

## Workforce authorization

Employee and attendance APIs accept either:
- the configured PETRUS setup API token (for controlled local setup / development); or
- a valid portal session whose role permissions allow the requested action.

Portal sessions are restricted to the company ID bound to the session. The default bootstrap administrator is assigned the institution's `company_admin` role. HR Manager has workforce management and attendance read permissions in the current seeded role catalogue.

Device revocation is employee-scoped: an employee may revoke only devices registered to that employee in the same company. Revocation invalidates all portal sessions associated with that device.

## Production setup guard

In non-production environments, the setup API guard retains the existing no-token developer convenience. In production, `PETRUS_DEV_API_TOKEN` must be configured for protected setup operations; requests without a matching token must authenticate through a valid portal session where that route permits it.

Keep this setup token in customer-controlled secret storage. It is a transitional bootstrap/control-plane credential, not a replacement for OIDC.

## Outstanding security gates

This increment is not a complete enterprise identity solution. Before production approval, implement and test:

- login throttling / progressive delay and credential-stuffing protections;
- password-change flow enforcing `must_change_password`;
- customer-operated OIDC / MFA and role mapping;
- full permission coverage for every management API and server-rendered route;
- administrator-managed device inventory and revocation UI;
- security tests for cookie handling, CSRF, tenant isolation, expiry, and concurrent revocation;
- audit retention, alerting, and operational monitoring.

The current session cookie uses SameSite=Lax as a baseline CSRF mitigation. Keep all state-changing browser endpoints same-origin and add explicit Origin/CSRF-token validation before supporting cross-site embedding or relaxed cookie policies.
