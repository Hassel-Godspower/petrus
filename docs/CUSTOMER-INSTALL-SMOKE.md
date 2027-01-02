# PETRUS customer installation smoke test

This runbook validates the release image, local database migrations, institutional
application provisioning, administrator bootstrap, and employee portal login.
Run it on a disposable customer-like Linux host before approving a release.

## Prerequisites

- Docker Engine and Docker Compose v2.
- A PETRUS release image published to GHCR.
- A customer-owned .env file with strong secrets. Do not commit or share it.
- The server's loopback port (default 3000) reachable from the test operator.
- If the GHCR package is private, authenticate with a read-only package token.

## Install and verify

1. Set PETRUS_VERSION to the exact release version in .env, for example 0.1.2.
   Set a strong URL-safe POSTGRES_PASSWORD, APP_BASE_URL=http://127.0.0.1:3000,
   and the required application secrets.
2. Validate the Compose model and confirm the app and migration services use
   images, not a build context:

       docker compose --env-file .env -f docker-compose.prod.yml config
       grep -nE '^[[:space:]]+(build:|image:)' docker-compose.prod.yml

3. Start the stack. The one-shot migration service must complete before the app starts:

       docker compose --env-file .env -f docker-compose.prod.yml pull
       docker compose --env-file .env -f docker-compose.prod.yml up -d
       docker compose --env-file .env -f docker-compose.prod.yml ps
       docker compose --env-file .env -f docker-compose.prod.yml logs migrate
       curl --fail http://127.0.0.1:3000/api/health

4. In PETRUS, open Companies → Create Application. Create a disposable test
   institution. Confirm the response includes its staff portal URL and that the
   URL opens the institution-branded portal.
5. Use the one-time administrator bootstrap flow documented by the deployed
   environment. Set the initial administrator password and confirm that the
   administrator can sign in at the staff portal.
6. Confirm the portal login response sets an HttpOnly session cookie and does not return a bearer token. The browser should not store a portal token in sessionStorage or localStorage.
7. Create or invite a test employee using the institution's workforce setup.
   Sign in with that employee's credentials. Confirm that the portal displays the
   institution branding and that a portal session/device record is persisted.
8. Verify migration idempotency by restarting the stack and checking that the
   migration service reports existing migrations as skipped:

       docker compose --env-file .env -f docker-compose.prod.yml up -d
       docker compose --env-file .env -f docker-compose.prod.yml logs migrate

9. Remove the disposable installation only after preserving any test evidence:

       docker compose --env-file .env -f docker-compose.prod.yml down

## Release acceptance notes

- Do not use real employee or operational data in this test.
- Confirm backups and restore separately before production acceptance.
- Confirm HTTPS at the customer-managed reverse proxy before exposing the portal.
- This smoke test does not certify the current local-credentials implementation
  as production IAM. OIDC/MFA, session hardening, and authorization enforcement
  remain separate security gates.
- The published image is version-tagged. Customer installations must pin
  PETRUS_VERSION; do not rely on a mutable latest tag.
