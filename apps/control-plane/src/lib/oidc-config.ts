import { z } from "zod";

const optionalUrl = z.string().trim().url().optional().or(z.literal("").transform(() => undefined));
const optionalText = z.string().trim().min(1).optional().or(z.literal("").transform(() => undefined));
const oidcEnvironmentSchema = z.object({
  enabled: z.boolean(), issuer: optionalUrl, clientId: optionalText,
  clientSecret: optionalText, redirectUri: optionalUrl,
  scopes: z.string().trim().min(1).default("openid profile email"),
});

export type OidcConfiguration = {
  enabled: boolean; configured: boolean; issuer?: string; clientId?: string;
  clientSecret?: string; redirectUri?: string; scopes: string[]; missing: string[];
};

export function getOidcConfiguration(): OidcConfiguration {
  const enabled = process.env.PETRUS_OIDC_ENABLED === "true";
  const parsed = oidcEnvironmentSchema.safeParse({
    enabled, issuer: process.env.PETRUS_OIDC_ISSUER,
    clientId: process.env.PETRUS_OIDC_CLIENT_ID,
    clientSecret: process.env.PETRUS_OIDC_CLIENT_SECRET,
    redirectUri: process.env.PETRUS_OIDC_REDIRECT_URI,
    scopes: process.env.PETRUS_OIDC_SCOPES || "openid profile email",
  });
  if (!parsed.success) return {
    enabled, configured: false, scopes: ["openid", "profile", "email"],
    missing: ["One or more OIDC settings have invalid formats."],
  };
  const value = parsed.data;
  const missing = value.enabled ? [
    !value.issuer ? "PETRUS_OIDC_ISSUER" : "",
    !value.clientId ? "PETRUS_OIDC_CLIENT_ID" : "",
    !value.clientSecret ? "PETRUS_OIDC_CLIENT_SECRET" : "",
    !value.redirectUri ? "PETRUS_OIDC_REDIRECT_URI" : "",
  ].filter(Boolean) : [];
  const issuerIsHttps = value.issuer?.startsWith("https://") ||
    (process.env.NODE_ENV !== "production" && value.issuer?.startsWith("http://localhost"));
  const redirectIsHttps = value.redirectUri?.startsWith("https://") ||
    (process.env.NODE_ENV !== "production" && value.redirectUri?.startsWith("http://localhost"));
  if (value.enabled && value.issuer && !issuerIsHttps) missing.push("OIDC issuer must use HTTPS; localhost HTTP is allowed only outside production.");
  if (value.enabled && value.redirectUri && !redirectIsHttps) missing.push("OIDC redirect URI must use HTTPS; localhost HTTP is allowed only outside production.");
  return {
    enabled: value.enabled, configured: value.enabled && missing.length === 0,
    issuer: value.issuer, clientId: value.clientId, redirectUri: value.redirectUri,
    clientSecret: value.clientSecret, scopes: value.scopes.split(/\\s+/).filter(Boolean), missing,
  };
}
