import * as oidc from "openid-client";
import { getOidcConfiguration } from "@/lib/oidc-config";

export async function discoverOidcProvider() {
  const settings = getOidcConfiguration();
  if (!settings.enabled || !settings.configured || !settings.issuer || !settings.clientId || !settings.clientSecret || !settings.redirectUri) {
    throw new Error("Customer OIDC is not fully configured");
  }
  const client = await oidc.discovery(
    new URL(settings.issuer),
    settings.clientId,
    settings.clientSecret
  );
  return { client, settings };
}

export { oidc };
