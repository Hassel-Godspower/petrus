import test from "node:test";
import assert from "node:assert/strict";
import { isCompanyWideWorkforceAdmin, isWithinOrganizationalScope, type PortalSessionContext } from "./organizational-scope.ts";

const base: PortalSessionContext = {
  sessionId: "s", companyId: "c", companyName: "Example", companySlug: "example",
  employeeId: "e1", employeeNumber: "E001", fullName: "Employee One", roleCode: "supervisor",
  departmentId: "d1", facilityId: "f1", permissions: ["workforce:read"], deviceId: null, expiresAt: new Date()
};

test("organizational scope requires matching department and facility", () => {
  assert.equal(isWithinOrganizationalScope(base, { departmentId: "d1", facilityId: "f1" }), true);
  assert.equal(isWithinOrganizationalScope(base, { departmentId: "d2", facilityId: "f1" }), false);
  assert.equal(isWithinOrganizationalScope(base, { departmentId: "d1", facilityId: "f2" }), false);
  assert.equal(isWithinOrganizationalScope(base, { departmentId: "d1", facilityId: null }), false);
});

test("employees may access their own record even when organizational scope differs", () => {
  assert.equal(isWithinOrganizationalScope(base, { employeeId: "e1", departmentId: "d2", facilityId: "f2" }), true);
  assert.equal(isWithinOrganizationalScope(base, { employeeId: "e2", departmentId: "d1", facilityId: "f1" }), true);
});

test("unscoped ordinary users are denied other employee records", () => {
  const unscoped = { ...base, departmentId: null, facilityId: null };
  assert.equal(isWithinOrganizationalScope(unscoped, { employeeId: "e2" }), false);
  assert.equal(isWithinOrganizationalScope(unscoped, { employeeId: "e1" }), true);
});

test("company administrators have institution-wide workforce scope", () => {
  const admin = { ...base, roleCode: "company_admin" };
  assert.equal(isCompanyWideWorkforceAdmin(admin), true);
  assert.equal(isWithinOrganizationalScope(admin, { departmentId: "d9", facilityId: "f9" }), true);
});
