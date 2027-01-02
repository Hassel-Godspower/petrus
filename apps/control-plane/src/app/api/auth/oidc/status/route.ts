import { NextResponse } from "next/server";
import { getOidcConfiguration } from "@/lib/oidc-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getOidcConfiguration();
  const response = NextResponse.json({
    provider: "oidc", enabled: config.enabled, configured: config.configured,
    issuer: config.issuer ?? null, clientId: config.clientId ?? null,
    redirectUri: config.redirectUri ?? null, scopes: config.scopes,
    issues: config.missing, authenticationActive: false,
    message: config.enabled && config.configured
      ? "OIDC configuration is present. Authentication flow activation is not part of this release."
      : config.enabled
        ? "OIDC is enabled but configuration is incomplete or invalid."
        : "OIDC is disabled. Existing local/bootstrap authentication remains in effect.",
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
