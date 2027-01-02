# @petrus/application-studio

Visual page/workspace composition for institutional portals and department dashboards.

## Upstream

- Puck (`@puckeditor/core`) — MIT. Adopt as a dependency when the Studio UI is implemented.
- Do not copy the full Puck repository into PETRUS; wrap the package with PETRUS permissions, tenant isolation, and publish-to-`app_config`.

## Status

Scaffold only. Runtime company apps use `app_config` JSON from the provisioning engine today.
