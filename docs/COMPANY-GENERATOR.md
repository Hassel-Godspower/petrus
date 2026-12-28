# Company Application Generator

The generator creates a customer-specific configuration package inside one PETRUS installation. It does not fork source code or create vendor-hosted infrastructure. The same tested application runtime renders the company's name, theme, operating model, facilities, departments, roles and enabled capability modules from its configuration.

## Generation stages

1. Validate company identity and unique slug.
2. Select operating model: upstream, midstream, downstream or integrated.
3. Register facilities and facility types.
4. Register departments and optional parent department relationships.
5. Select capability modules. Unsupported industry modules remain marked `planned` and cannot be enabled as functional modules.
6. Create default roles and company administrator.
7. Persist configuration transactionally.
8. Emit a versioned JSON manifest for review, backup or controlled migration.

## Design rule

Configuration is data, not generated executable code. This keeps upgrades safe and allows a single signed release to serve different customer configurations.
