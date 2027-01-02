import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { hashToken, newDeviceKey, newSessionToken } from "@/lib/portal-auth";
import { PORTAL_SESSION_COOKIE } from "@/lib/portal-session";
import { OIDC_BROWSER_BINDING_COOKIE } from "@/lib/oidc-constants";
import { discoverOidcProvider, oidc } from "@/lib/oidc-client";

export const dynamic = "force-dynamic";

function portalRedirect(slug: string, result: "failed" | "success", baseUrl: string) {
  const response = NextResponse.redirect(new URL(`/portal/${encodeURIComponent(slug)}?sso=${result}`, baseUrl));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(req: NextRequest) {
  const state = req.nextUrl.searchParams.get("state");
  const browserBinding = req.cookies.get(OIDC_BROWSER_BINDING_COOKIE)?.value;
  if (!state || !browserBinding) return NextResponse.json(
    { error: "Invalid or unbound OIDC response" }, { status: 400, headers: { "Cache-Control": "no-store" } }
  );

  try {
    const transactionResult = await db.execute(sql`
      DELETE FROM oidc_authorization_transactions
      WHERE state_hash = ${hashToken(state)}
        AND browser_binding_hash = ${hashToken(browserBinding)}
        AND expires_at > now()
      RETURNING company_id, nonce, code_verifier
    `);
    const transactionRows = (transactionResult as any).rows ?? transactionResult;
    const transaction = Array.isArray(transactionRows) ? transactionRows[0] : null;
    if (!transaction) return NextResponse.json(
      { error: "OIDC transaction expired, unbound or already used" }, { status: 400, headers: { "Cache-Control": "no-store" } }
    );

    const { client, settings } = await discoverOidcProvider();
    const responseIssuer = req.nextUrl.searchParams.get("iss");
    if (responseIssuer && responseIssuer !== settings.issuer) throw new Error("Authorization response issuer mismatch");
    const tokens = await oidc.authorizationCodeGrant(client, new URL(req.url), {
      pkceCodeVerifier: transaction.code_verifier as string,
      expectedState: state, expectedNonce: transaction.nonce as string
    });
    const claims = tokens.claims();
    const subject = claims?.sub;
    const issuer = claims?.iss;
    if (typeof subject !== "string" || typeof issuer !== "string" || issuer !== settings.issuer) throw new Error("OIDC identity claims are invalid");

    const companyResult = await db.execute(sql`SELECT slug FROM companies WHERE id = ${transaction.company_id} LIMIT 1`);
    const companyRows = (companyResult as any).rows ?? companyResult;
    const company = Array.isArray(companyRows) ? companyRows[0] : null;
    if (!company?.slug) return NextResponse.json({ error: "Institution is unavailable" }, { status: 400 });

    // Explicit pre-provisioned identity mapping only. Email is never used to auto-link.
    const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";
    const mappedResult = await db.execute(sql`
      SELECT u.id AS user_id, u.company_id, u.employee_id, u.username,
        e.employee_number, e.status AS employee_status, c.slug AS company_slug
      FROM users u
      JOIN employees e ON e.id = u.employee_id AND e.company_id = u.company_id
      JOIN companies c ON c.id = u.company_id
      WHERE u.company_id = ${transaction.company_id}
        AND u.external_issuer = ${issuer} AND u.external_subject = ${subject}
        AND u.status = 'active' AND e.status = 'active'
        AND c.status = 'active' AND c.portal_enabled = true
        AND c.installation_id = ${installationId}
      LIMIT 1
    `);
    const mappedRows = (mappedResult as any).rows ?? mappedResult;
    const mapped = Array.isArray(mappedRows) ? mappedRows[0] : null;
    if (!mapped) {
      await db.execute(sql`
        INSERT INTO audit_events (company_id, actor, action, resource_type, metadata)
        VALUES (${transaction.company_id}, 'oidc:unmapped', 'portal.oidc_login_denied', 'user',
          ${JSON.stringify({ issuer, subjectHash: hashToken(subject) })}::jsonb)
      `);
      return portalRedirect(company.slug as string, "failed", settings.redirectUri!);
    }

    const token = newSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);
    const deviceResult = await db.execute(sql`
      INSERT INTO devices (company_id, employee_id, device_key, label, platform, user_agent, last_seen_at)
      VALUES (${mapped.company_id}, ${mapped.employee_id}, ${newDeviceKey()}, 'OIDC web session',
        'web', ${req.headers.get("user-agent") || null}, now()) RETURNING id
    `);
    const deviceRows = (deviceResult as any).rows ?? deviceResult;
    const deviceId = Array.isArray(deviceRows) ? deviceRows[0]?.id ?? null : null;
    await db.execute(sql`
      INSERT INTO portal_sessions (company_id, employee_id, device_id, token_hash, expires_at, device_label)
      VALUES (${mapped.company_id}, ${mapped.employee_id}, ${deviceId}, ${tokenHash}, ${expiresAt.toISOString()}, 'OIDC web session')
    `);
    await db.execute(sql`UPDATE users SET last_login_at = now(), updated_at = now() WHERE id = ${mapped.user_id}`);
    await db.execute(sql`
      INSERT INTO audit_events (company_id, actor, action, resource_type, resource_id, metadata)
      VALUES (${mapped.company_id}, ${`user:${mapped.username}`}, 'portal.oidc_login', 'portal_session',
        (SELECT id::text FROM portal_sessions WHERE token_hash = ${tokenHash}),
        ${JSON.stringify({ issuer, provider: "oidc" })}::jsonb)
    `);

    const response = portalRedirect(mapped.company_slug as string, "success", settings.redirectUri!);
    response.cookies.set(PORTAL_SESSION_COOKIE, token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", expires: expiresAt
    });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch {
    return NextResponse.json({ error: "Single sign-on could not be completed" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
}
