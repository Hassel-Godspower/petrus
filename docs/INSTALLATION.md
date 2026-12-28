# Installation and recovery runbook

1. Provision a customer-owned Linux server/VM and restrict administrative access.
2. Transfer the signed PETRUS release and, for offline installs, its image archive.
3. Run `./deployment/petrus check`.
4. Run `./deployment/petrus configure` and set strong unique secrets in `.env`.
5. For offline deployment, import the verified image archive with `./deployment/petrus import-images release-images.tar`.
6. Run `./deployment/petrus install --offline` or `./deployment/petrus install`.
7. Verify `./deployment/petrus status` and complete the initial company setup.
8. Configure customer-managed TLS, firewall, backup destination, identity provider and monitoring before production use.

Never send `.env`, database dumps, employee records or customer operational data to HighValue as part of routine support. Diagnostic exports must be explicitly reviewed and authorized by the customer.
