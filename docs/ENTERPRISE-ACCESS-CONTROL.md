# PETRUS Enterprise Access Control

## Phase J foundation
PETRUS now provides an institution-owned role catalogue, explicit permission vocabulary, audited custom-role creation, and employee-to-role assignment.

- Roles are scoped to one company; role codes are unique within that institution.
- Employees retain department and facility attributes separately from their assigned role.
- System roles cannot be deleted. The company administrator role cannot be edited.
- Custom role permissions are restricted to the explicit permission catalogue.
- Privileged administration grants are reserved for the company administrator.
- OIDC issuer/subject identity mapping remains separate from PETRUS authorization. Email and IdP role claims are not trusted.
- Role creation, updates, deletion and employee role assignment create audit events.

## API
- GET/POST /api/access/roles
- PATCH/DELETE /api/access/roles/:id
- GET/POST /api/access/assignments

Portal requests require company_admin or access:manage. Installation setup requests retain the production setup-token guard. Queries constrain company ownership and PETRUS_INSTALLATION_ID.

## Built-in roles
CEO, Executive, Department Manager, Supervisor, HR Manager, HSE Officer, Finance Officer, IT Administrator, Employee and Auditor are provisioned for existing institutions by migration 0011 and for newly provisioned institutions by the migration baseline only after it has been applied.

## Security boundary
Employee department and facility attributes are not yet a complete row-level authorization policy. This phase does not claim that every operational endpoint enforces facility/department scope. A route-by-route authorization inventory, scope-aware query layer, and cross-scope isolation tests are mandatory before production acceptance. The Experience Centre role selector remains synthetic.

Apply migration 0011 through the normal customer-owned PostgreSQL migration runner after a verified backup.
