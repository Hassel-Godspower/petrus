import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { companies } from "@/lib/schema";
import { and, eq } from "drizzle-orm";
import { hashToken } from "@/lib/portal-auth";
import { OIDC_BROWSER_BINDING_COOKIE, OIDC_BROWSER_BINDING_TTL_SECONDS } from "@/lib/oidc-constants";
import { discoverOidcProvider, oidc } from "@/lib/oidc-client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  try {
    const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";
    const [company] = await db.select({ id: companies.id, slug: companies.slug })
      .from(companies)
      .where(and(eq(companies.installationId, installationId), eq(companies.slug, slug), eq(companies.portalEnabled, true), eq(companies.status, "active")))
      .limit(1);
    if (!company) return NextResponse.json({ error: "Institution not found" }, { status: 404 });

    const { client, settings } = await discoverOidcProvider();
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const codeVerifier = oidc.randomPKCECodeVerifier();
    const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);
    const existingBinding = req.cookies.get(OIDC_BROWSER_BINDING_COOKIE)?.value;
    const browserBinding = existingBinding || randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await db.execute(sql`DELETE FROM oidc_authorization_transactions WHERE expires_at <= now()`);
    await db.execute(sql`
      INSERT INTO oidc_authorization_transactions
        (company_id, state_hash, browser_binding_hash, nonce, code_verifier, expires_at)
      VALUES
        (${company.id}, ${hashToken(state)}, ${hashToken(browserBinding)}, ${nonce}, ${codeVerifier}, ${expiresAt.toISOString()})
    `);

    const authorizationUrl = oidc.buildAuthorizationUrl(client, {
      client_id: settings.clientId!, redirect_uri: settings.redirectUri!,
      response_type: "code", scope: settings.scopes.join(" "),
      state, nonce, code_challenge: codeChallenge, code_challenge_method: "S256"
    });
    const response = NextResponse.redirect(authorizationUrl);
    if (!existingBinding) response.cookies.set(OIDC_BROWSER_BINDING_COOKIE, browserBinding, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/api/auth/oidc", maxAge: OIDC_BROWSER_BINDING_TTL_SECONDS
    });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch {
    return NextResponse.json({ error: "Customer identity provider is unavailable or not configured" }, { status: 503 });
  }
}
