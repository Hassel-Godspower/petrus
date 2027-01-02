import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/portal-auth";
import { requireDevAuth } from "@/lib/auth";

export const PORTAL_SESSION_COOKIE = "petrus_portal_session";
const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";

export type PortalSessionContext = {
  sessionId: string; companyId: string; companyName: string; companySlug: string;
  employeeId: string; employeeNumber: string; fullName: string; roleCode: string;
  departmentId: string | null; facilityId: string | null;
  permissions: string[]; deviceId: string | null; expiresAt: Date;
};

type SessionScope = { slug?: string; companyId?: string };

export async function resolvePortalSession(req: NextRequest, scope: SessionScope = {}): Promise<PortalSessionContext | null> {
  const token = req.cookies.get(PORTAL_SESSION_COOKIE)?.value;
  if (!token) return null;
  const result = await db.execute(sql`
    SELECT ps.id AS session_id, ps.company_id, c.name AS company_name,
      c.slug AS company_slug, ps.employee_id, e.employee_number,
      concat_ws(' ', e.first_name, e.last_name) AS full_name,
      e.department_id, e.facility_id,
      COALESCE(r.code, 'employee') AS role_code,
      COALESCE(r.permissions, '[]'::jsonb) AS permissions,
      ps.device_id, ps.expires_at
    FROM portal_sessions ps
    JOIN companies c ON c.id = ps.company_id
    JOIN employees e ON e.id = ps.employee_id AND e.company_id = ps.company_id
    LEFT JOIN employee_credentials ec
      ON ec.employee_id = ps.employee_id AND ec.company_id = ps.company_id
      AND ec.disabled_at IS NULL
    LEFT JOIN users u
      ON u.employee_id = ps.employee_id AND u.company_id = ps.company_id AND u.status = 'active'
      AND u.external_issuer IS NOT NULL AND u.external_subject IS NOT NULL
    LEFT JOIN company_roles r ON r.id = e.role_id AND r.company_id = e.company_id
    LEFT JOIN devices d ON d.id = ps.device_id AND d.company_id = ps.company_id
    WHERE ps.token_hash = ${hashToken(token)}
      AND ps.revoked_at IS NULL
      AND ps.expires_at IS NOT NULL AND ps.expires_at > now()
      AND e.status = 'active'
      AND (ec.id IS NOT NULL OR u.id IS NOT NULL)
      AND c.portal_enabled = true
      AND c.installation_id = ${installationId}
      AND (ps.device_id IS NULL OR (d.id IS NOT NULL AND d.revoked_at IS NULL))
      AND (${scope.slug ?? null}::text IS NULL OR c.slug = ${scope.slug ?? null})
      AND (${scope.companyId ?? null}::uuid IS NULL OR ps.company_id = ${scope.companyId ?? null})
    LIMIT 1
  `);
  const rows = (result as any).rows ?? result;
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return null;
  const rawPermissions = row.permissions;
  const permissions = Array.isArray(rawPermissions)
    ? rawPermissions.filter((item: unknown): item is string => typeof item === "string") : [];
  return {
    sessionId: row.session_id, companyId: row.company_id, companyName: row.company_name,
    companySlug: row.company_slug, employeeId: row.employee_id, employeeNumber: row.employee_number,
    fullName: row.full_name, roleCode: row.role_code,
    departmentId: row.department_id ?? null, facilityId: row.facility_id ?? null,
    permissions, deviceId: row.device_id ?? null, expiresAt: new Date(row.expires_at)
  };
}

function hasPermission(granted: string[], required: string): boolean {
  if (granted.includes("*") || granted.includes(required)) return true;
  const [area] = required.split(":");
  if (granted.includes(`${area}:*`)) return true;
  if (required === "workforce:manage" || required === "attendance:manage") return granted.includes("workforce:admin");
  if (required === "workforce:read") return granted.some((p) => ["workforce:manage", "workforce:admin"].includes(p));
  if (required === "attendance:read") return granted.includes("attendance:manage") || granted.includes("workforce:admin");
  return false;
}

export function isCompanyWideWorkforceAdmin(session: PortalSessionContext): boolean {
  return session.roleCode === "company_admin" || session.permissions.includes("*") ||
    session.permissions.includes("workforce:admin");
}

export function isWithinOrganizationalScope(
  session: PortalSessionContext,
  target: { employeeId?: string | null; departmentId?: string | null; facilityId?: string | null }
): boolean {
  if (isCompanyWideWorkforceAdmin(session)) return true;
  if (target.employeeId && target.employeeId === session.employeeId) return true;
  if (!session.departmentId && !session.facilityId) return false;
  if (session.departmentId && target.departmentId !== session.departmentId) return false;
  if (session.facilityId && target.facilityId !== session.facilityId) return false;
  return true;
}

export async function requireCompanyWorkforceAccess(req: NextRequest, companyId: string, permission: string): Promise<NextResponse | null> {
  const devDenied = requireDevAuth(req);
  if (!devDenied) return null;
  let session: PortalSessionContext | null = null;
  try { session = await resolvePortalSession(req, { companyId }); }
  catch { return NextResponse.json({ error: "Authentication service unavailable" }, { status: 503 }); }
  if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!hasPermission(session.permissions, permission)) return NextResponse.json({ error: "You do not have permission to perform this action" }, { status: 403 });
  return null;
}
