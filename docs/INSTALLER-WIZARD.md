# PETRUS Installer Wizard

## Purpose

The institutional application wizard is the customer-facing configuration path after PETRUS has been installed and its database migrations have completed. It is not a substitute for host installation, database provisioning, TLS, backup configuration, or identity-provider setup.

## Wizard sequence

1. **Institution** — enter the organisation name, country, operating model, and first facility.
2. **Access & modules** — select local, optional gateway, or customer-managed domain access and select the initial module set.
3. **Review & create** — review the complete configuration before submitting CREATE APPLICATION.
4. **Success** — display the generated employee portal URL and application configuration download link.

## Validation and recovery

- The browser validates required fields at each step to provide immediate feedback.
- The API independently validates the complete payload with the company Zod schema. Browser validation is convenience only; the API is authoritative.
- A malformed request returns HTTP 400 with field-level validation messages.
- A duplicate institution slug or facility/department code returns HTTP 409 with a plain-language correction.
- Database unavailability returns HTTP 503 with a database connectivity message.
- Provisioning runs inside one database transaction. A failed transaction must not leave a partially created institution.
- If the browser loses the response after submission, the operator must check Company environments before retrying, because the transaction may have committed even if the client did not receive the response.

## CREATE APPLICATION outcome

The success view displays the staff portal URL and application configuration link. The operator should:

1. Copy the employee portal URL.
2. Open it and confirm the institution portal renders.
3. Complete the first-administrator bootstrap and login process using the deployment's documented bootstrap flow.
4. Confirm the administrator can authenticate and the portal shows the correct institution.
5. Only distribute the portal URL after access routing, TLS, and identity configuration are verified.

For `gateway` and `custom_domain` modes, the URL generated from saved configuration is not proof that DNS, TLS, tunnel, or ingress routing is live. Complete the operator checklist in [Gateway Contract](./GATEWAY-CONTRACT.md). Local mode must not depend on a gateway.

## Acceptance smoke test

- Submit invalid institution and facility values; confirm the wizard prevents moving forward and explains the issue.
- Select custom-domain mode without a domain; confirm the wizard blocks submission.
- Select local mode with no public URL; confirm the review explicitly shows that the customer installation configuration will be used.
- Create a disposable institution and confirm a success view with a copyable portal URL.
- Open the portal URL and confirm the institution portal responds.
- Submit a duplicate institution name; confirm a readable conflict message rather than a raw database error.
- Confirm that a database outage produces a clear service-unavailable message and no partial institution rows.
- Check Company environments after a simulated lost response before attempting another submission.

## Security boundaries

- The wizard does not display database credentials or secret environment values.
- The API continues to require an authorised setup identity.
- Employee portal sessions remain governed by the portal session controls, not by the wizard's client-side state.
- No gateway, DNS, certificate, email, OIDC, or mobile push integration is fabricated by this wizard.
