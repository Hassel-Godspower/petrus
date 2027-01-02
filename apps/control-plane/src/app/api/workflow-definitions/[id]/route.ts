import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireDevAuth } from "@/lib/auth";
import { resolvePortalSession } from "@/lib/portal-session";
import { workflowDefinitionSchema } from "@/lib/workflow-definition";

export const dynamic = "force-dynamic";
const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";
const updateSchema = z.object({
  action: z.enum(["save", "publish", "archive"]),
  name: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  definition: workflowDefinitionSchema.optional(),
}).strict();

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  let raw: unknown;
  try { raw = await req.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Invalid workflow update.", details: parsed.error.flatten() }, { status: 400 });

  const setupDenied = requireDevAuth(req);
  let companyId: string | null = null;
  let actor = "installation-admin";
  if (setupDenied) {
    let session;
    try { session = await resolvePortalSession(req); } catch {
      return NextResponse.json({ error: "Authentication service unavailable" }, { status: 503 });
    }
    if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const canManage = session.roleCode === "company_admin" || session.permissions.includes("*") || session.permissions.includes("workflow:manage");
    if (!canManage) return NextResponse.json({ error: "Workflow administration permission is required" }, { status: 403 });
    companyId = session.companyId;
    actor = `employee:${session.employeeNumber}`;
  }

  try {
    const lookup = await db.execute(sql`
      SELECT id, company_id, key, version, status FROM workflow_definitions
      WHERE id = ${id} AND (${companyId}::uuid IS NULL OR company_id = ${companyId})
        AND EXISTS (SELECT 1 FROM companies c WHERE c.id = workflow_definitions.company_id AND c.installation_id = ${installationId})
      LIMIT 1
    `);
    const rows = (lookup as any).rows ?? lookup;
    const current = Array.isArray(rows) ? rows[0] : null;
    if (!current) return NextResponse.json({ error: "Workflow not found in this installation." }, { status: 404 });
    if (current.status !== "draft") return NextResponse.json({ error: "Published or archived workflow versions are immutable. Create a new version to make changes." }, { status: 409 });

    let update;
    if (parsed.data.action === "save") {
      if (!parsed.data.definition) return NextResponse.json({ error: "A validated definition is required to save." }, { status: 400 });
      update = await db.execute(sql`
        UPDATE workflow_definitions
        SET definition = ${JSON.stringify(parsed.data.definition)}::jsonb,
            name = COALESCE(${parsed.data.name ?? null}, name),
            description = COALESCE(${parsed.data.description ?? null}, description),
            updated_at = now()
        WHERE id = ${id} AND company_id = ${current.company_id} AND status = 'draft'
        RETURNING id, company_id, key, name, description, engine, version, status, definition, created_by, created_at, updated_at
      `);
    } else {
      update = await db.execute(sql`
        UPDATE workflow_definitions
        SET status = ${parsed.data.action === "publish" ? "published" : "archived"},
            published_at = CASE WHEN ${parsed.data.action === "publish"} THEN now() ELSE published_at END,
            updated_at = now()
        WHERE id = ${id} AND company_id = ${current.company_id} AND status = 'draft'
        RETURNING id, company_id, key, name, description, engine, version, status, definition, created_by, created_at, updated_at, published_at
      `);
    }
    const updatedRows = (update as any).rows ?? update;
    const workflow = Array.isArray(updatedRows) ? updatedRows[0] : null;
    if (!workflow) return NextResponse.json({ error: "Workflow changed while this request was being processed. Reload and retry." }, { status: 409 });
    await db.execute(sql`
      INSERT INTO audit_events (company_id, actor, action, resource_type, resource_id, metadata)
      VALUES (${current.company_id}, ${actor}, ${"workflow.definition." + parsed.data.action}, 'workflow_definition', ${id},
        ${JSON.stringify({ key: current.key, version: current.version })}::jsonb)
    `);
    return NextResponse.json({ workflow });
  } catch {
    return NextResponse.json({ error: "Workflow definition update failed. Check database connectivity and migration status." }, { status: 503 });
  }
}
