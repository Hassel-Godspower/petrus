export type OrganizationalScopePrincipal = {
  employeeId: string;
  roleCode: string;
  departmentId: string | null;
  facilityId: string | null;
  permissions: string[];
};

export function isCompanyWideWorkforceAdmin(session: OrganizationalScopePrincipal): boolean {
  return session.roleCode === "company_admin" || session.permissions.includes("*") ||
    session.permissions.includes("workforce:admin");
}

export function isWithinOrganizationalScope(
  session: OrganizationalScopePrincipal,
  target: { employeeId?: string | null; departmentId?: string | null; facilityId?: string | null }
): boolean {
  if (isCompanyWideWorkforceAdmin(session)) return true;
  if (target.employeeId && target.employeeId === session.employeeId) return true;
  if (!session.departmentId && !session.facilityId) return false;
  if (session.departmentId && target.departmentId !== session.departmentId) return false;
  if (session.facilityId && target.facilityId !== session.facilityId) return false;
  return true;
}
