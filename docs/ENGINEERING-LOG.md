# PETRUS Engineering Log

## Phase G — Customer OIDC sign-in and browser-binding hardening
- Implemented customer-operated OIDC Authorization Code + PKCE using openid-client, with customer issuer discovery and a disabled-by-default feature flag.
- Uses S256 PKCE, random state and nonce, and five-minute one-time server-side transactions.
- Hardened the authorization transaction against login CSRF by binding it to an HttpOnly, SameSite=Lax browser cookie; callback requires both matching state and browser binding.
- Added exact configured callback-path validation, HTTPS enforcement, required openid scope and authorization-response issuer comparison when supplied.
- External identities remain explicitly pre-provisioned by company + issuer + subject. Email auto-linking and IdP permission mapping are not allowed.
- Successful sign-in creates the existing hashed HttpOnly PETRUS portal session and device record; local break-glass login remains.
- Added migration 0010 and automated configuration tests.
- Live customer IdP, disposable Keycloak hostile-case suite, customer database migration, admin identity provisioning UI, login throttling, provider logout and full API authorization inventory remain outstanding.

## Experience Centre — Role-based preview and mobile optimization
- Expanded the role preview to CEO, executive, department manager, supervisor, employee, HR manager, HSE officer, finance officer and IT administrator.
- Each role has a distinct sample workspace, dashboard content, operational responsibilities and scoped sample data.
- Employee and supervisor roles can exercise the synthetic task/evidence/verification lifecycle; manager and executive roles see department or enterprise reporting.
- HR, HSE, finance and IT previews show separate illustrative work areas and explicitly do not claim live production integration.
- Added responsive role selection, mobile-first task layout, horizontally scrollable tables, touch-sized controls, focus-visible states and reduced-motion support.
- Updated the public Experience Centre header and workspace spacing for narrow screens.
- The role switcher is a sales-preview simulation only; production authorization remains enforced by customer-configured PETRUS roles and API guards.
