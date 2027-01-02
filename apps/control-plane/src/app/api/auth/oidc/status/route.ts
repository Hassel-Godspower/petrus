import { NextResponse } from "next/server";
import { getOidcConfiguration } from "@/lib/oidc-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getOidcConfiguration();
  const response = NextResponse.json({
    provider: "oidc", enabled: config.enabled, configured: config.configured,
    issuer: config.issuer ?? null, clientId: config.clientId ?? null,
    redirectUri: config.redirectUri ?? null, scopes: config.scopes,
    issues: config.missing, authenticationActive: config.configured,
    message: config.configured
      ? "OIDC Authorization Code + PKCE is enabled. Only pre-provisioned company identity mappings can sign in."
      : config.enabled
        ? "OIDC is enabled but configuration is incomplete or invalid."
        : "OIDC is disabled. Existing local/bootstrap authentication remains in effect."
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
