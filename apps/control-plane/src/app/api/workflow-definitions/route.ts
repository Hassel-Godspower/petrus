import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireDevAuth } from "@/lib/auth";
import { resolvePortalSession } from "@/lib/portal-session";
import { workflowDefinitionSchema, workflowKeySchema, workflowVersionSchema } from "@/lib/workflow-definition";

export const dynamic = "force-dynamic";
const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";

async function access(req: NextRequest, requestedCompanyId?: string) {
  const setupDenied = requireDevAuth(req);
  if (!setupDenied) {
    return { companyId: requestedCompanyId || null, actor: "installation-admin" };
  }
  let session;
  try {
    session = await resolvePortalSession(req, requestedCompanyId ? { companyId: requestedCompanyId } : {});
  } catch {
    return { response: NextResponse.json({ error: "Authentication service unavailable" }, { status: 503 }) };
  }
  if (!session) return { response: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  const canManage = session.roleCode === "company_admin" ||
    session.permissions.includes("*") ||
    session.permissions.includes("workflow:manage");
  if (!canManage) return { response: NextResponse.json({ error: "Workflow administration permission is required" }, { status: 403 }) };
  return { companyId: session.companyId, actor: `employee:${session.employeeNumber}` };
}

const createSchema = z.object({
  companyId: z.string().uuid().optional(),
  key: workflowKeySchema,
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  version: workflowVersionSchema.default("1.0.0"),
  definition: workflowDefinitionSchema,
}).strict();

export async function GET(req: NextRequest) {
  const requestedCompanyId = req.nextUrl.searchParams.get("companyId") || undefined;
  const auth = await access(req, requestedCompanyId);
  if (auth.response) return auth.response;
  if (!auth.companyId) return NextResponse.json({ error: "companyId is required for installation-admin access" }, { status: 400 });
  try {
    const result = await db.execute(sql`
      SELECT id, company_id, key, name, description, engine, version, status,
        definition, external_key, created_by, created_at, updated_at, published_at
      FROM workflow_definitions
      WHERE company_id = ${auth.companyId}
        AND EXISTS (SELECT 1 FROM companies c WHERE c.id = workflow_definitions.company_id AND c.installation_id = ${installationId})
      ORDER BY key ASC, created_at DESC
      LIMIT 500
    `);
    return NextResponse.json({ workflows: result.rows ?? result });
  } catch {
    return NextResponse.json({ error: "Workflow definitions are unavailable. Apply database migrations through 0007 and check PostgreSQL." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  let raw: unknown;
  try { raw = await req.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Workflow definition validation failed.", details: parsed.error.flatten() }, { status: 400 });

  const auth = await access(req, parsed.data.companyId);
  if (auth.response) return auth.response;
  if (!auth.companyId) return NextResponse.json({ error: "companyId is required for installation-admin access" }, { status: 400 });

  try {
    const inserted = await db.execute(sql`
      INSERT INTO workflow_definitions
        (company_id, key, name, description, engine, version, status, definition, created_by)
      SELECT c.id, ${parsed.data.key}, ${parsed.data.name}, ${parsed.data.description ?? null},
        'temporal', ${parsed.data.version}, 'draft', ${JSON.stringify(parsed.data.definition)}::jsonb, ${auth.actor}
      FROM companies c
      WHERE c.id = ${auth.companyId} AND c.installation_id = ${installationId}
      RETURNING id, company_id, key, name, description, engine, version, status, definition, created_by, created_at, updated_at
    `);
    const rows = (inserted as any).rows ?? inserted;
    const workflow = Array.isArray(rows) ? rows[0] : null;
    if (!workflow) return NextResponse.json({ error: "Institution not found in this PETRUS installation." }, { status: 404 });
    await db.execute(sql`
      INSERT INTO audit_events (company_id, actor, action, resource_type, resource_id, metadata)
      VALUES (${auth.companyId}, ${auth.actor}, 'workflow.definition.created', 'workflow_definition', ${workflow.id},
        ${JSON.stringify({ key: workflow.key, version: workflow.version })}::jsonb)
    `);
    return NextResponse.json({ workflow }, { status: 201 });
  } catch (error: any) {
    if (error?.code === "23505") return NextResponse.json({ error: "That workflow key and version already exist. Create the next version instead." }, { status: 409 });
    return NextResponse.json({ error: "Workflow definition could not be saved." }, { status: 500 });
  }
}
