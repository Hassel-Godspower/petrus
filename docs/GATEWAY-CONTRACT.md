# PETRUS Gateway and Custom-Domain Contract

**Status:** Contract and operator guidance; no live gateway is provisioned by this document.

## 1. Purpose and authority

PETRUS runs on infrastructure owned or controlled by the customer. The customer installation remains the system of record for identity, operational data, PostgreSQL, files, audit events, and application execution.

A gateway is an optional network front door. It may provide a stable HTTPS hostname and route authorised requests to a customer-approved PETRUS ingress. It is not a second application runtime, operational database, file store, identity authority, or backup destination.

The local access mode must remain fully usable without a Cloudflare account, HighValue connectivity, public DNS, or any gateway service.

## 2. Access modes

| Mode | Intended address | Routing owner | Mandatory external dependency |
|---|---|---|---|
| `local` | Customer-configured local or private URL | Customer IT | None |
| `gateway` | `https://{slug}.petrus.highvaluesolutions.net` (future convention) | Authorised gateway operator plus customer origin owner | Only if the customer opts in |
| `custom_domain` | Customer-selected hostname | Customer IT / DNS administrator | Customer-selected DNS and ingress |

The hostname convention is a naming contract only. A generated gateway slug or URL does not create DNS, a Cloudflare tunnel, an origin route, a TLS certificate, or a working service.

## 3. Gateway request path

The intended future path is:

1. Employee device resolves the institution hostname.
2. HTTPS terminates at a customer-approved gateway edge.
3. The edge validates the hostname and applies configured access/rate controls.
4. The edge forwards HTTPS application traffic through a customer-approved private connectivity path to the PETRUS application ingress.
5. PETRUS authenticates the employee and enforces institution, company, role, and resource scope.
6. Operational reads/writes remain inside the customer installation.

The gateway must not connect directly to PostgreSQL, object-storage administration ports, Docker sockets, or OT/SCADA networks. Do not publish internal database ports or expose control-system networks as a side effect of portal access.

## 4. DNS, TLS, and origin configuration

The exact DNS record type and target depend on the gateway or customer ingress selected by the operator. PETRUS must not invent a CNAME target, tunnel ID, IP address, certificate, or Cloudflare account configuration.

Before a hostname is announced to employees, the responsible operator must:

- Create the DNS record pointing to the approved ingress target.
- Configure a valid TLS certificate and HTTPS-only policy.
- Configure the gateway/tunnel/reverse proxy route to the customer PETRUS application origin.
- Restrict origin reachability so the application is not unintentionally exposed around the gateway.
- Preserve the original host and correctly handle forwarded headers only from trusted proxy addresses.
- Test the portal, API routes, cookies, redirects, logout, and session expiry from an authorised external network.
- Record ownership, change procedure, renewal responsibility, and rollback steps.

For `custom_domain`, the customer owns DNS, certificate lifecycle, ingress routing, and domain verification. A saved custom-domain string is not a verified domain.

## 5. Security and privacy requirements

- The customer PETRUS server remains the source of truth; the gateway stores no operational business data.
- Use HTTPS end-to-end where supported and restrict origin access to trusted gateway/customer ingress sources.
- Do not trust arbitrary `X-Forwarded-*` headers. Configure an explicit trusted-proxy boundary.
- Enforce host allowlisting and reject unexpected hostnames.
- Preserve PETRUS cookie protections; do not weaken SameSite, Secure, or HttpOnly settings to make proxying work.
- Add explicit Origin/CSRF protections before enabling cross-site embedding or relaxed cookie policies.
- Never route gateway traffic into OT/SCADA segments. Any industrial-system integration must use a separately approved, segmented integration boundary.
- Gateway failure must not corrupt or interrupt local database authority; local access should remain available when the customer network permits it.

## 6. Configuration and verification states

The current PETRUS company record stores `access_mode`, `public_base_url`, `gateway_slug`, and `custom_domain`. These are configuration values, not health attestations.

Until a real gateway integration and probe are implemented, the UI must describe gateway/custom-domain configuration as **verification required**. It must not display “connected”, “secure”, “active”, or “healthy” solely because a field is populated.

## 7. Future gateway contract

A future gateway control plane may manage institution slug allocation, route registration, origin binding, certificate status, health probes, audit history, and safe deprovisioning. It must use customer-authorised credentials, expose a documented API contract, and avoid becoming a dependency for local installations.

The expected institution hostname convention is:

`{slug}.petrus.highvaluesolutions.net`

The actual zone may be configured through `PETRUS_GATEWAY_ZONE`. DNS and route activation must be performed and verified by the gateway operator; this repository change does not activate that hostname.
