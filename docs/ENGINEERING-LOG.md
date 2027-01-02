

## Phase K — organizational authorization enforcement foundation
- Portal session context now includes the authenticated employee's department and facility identifiers.
- Added a shared, testable organizational-scope policy. Company administrators and explicit workforce administrators retain company-wide workforce scope; other users are constrained to their assigned department/facility, with self-only fallback for unscoped accounts.
- Employee list results are filtered server-side by organizational scope. Employee creation is denied when a portal administrator has no organizational scope and rejects target departments/facilities outside the caller's scope.
- Employee creation validates department and facility ownership against the selected institution; audit attribution now records the authenticated employee or installation operator.
- Institution detail API no longer exposes company records anonymously; it requires trusted installation developer authentication or a same-institution portal session with institution read/manage permission.
- Added automated scope-policy tests. This is an incremental foundation: attendance, cases, workflow, document and reporting routes still require a complete resource-by-resource authorization pass and hostile integration tests.
