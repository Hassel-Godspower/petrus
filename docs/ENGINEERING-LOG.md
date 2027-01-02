# PETRUS Engineering Log

## Phase J — Enterprise access administration foundation
- Added migration 0011 for system-role metadata, administrator permissions and the expanded built-in operational role catalogue.
- Added strict Zod validation and a controlled permission vocabulary.
- Added institution-scoped role catalogue APIs and employee role assignment APIs.
- Added audit events for role creation, update, deletion and employee role assignment.
- Protected system-role deletion and the company_admin role from modification; privileged grants are reserved for company administrators.
- Added the Access Administration page for viewing roles, creating custom roles and assigning roles to employees.
- Queries constrain institution ownership and installation ID. OIDC identity linking remains separate from local PETRUS role assignment.
- Department/facility attributes are not yet complete row-level authorization. Full route inventory, scoped query enforcement and hostile cross-scope tests remain mandatory.
