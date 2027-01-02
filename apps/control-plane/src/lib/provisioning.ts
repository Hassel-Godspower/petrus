/**
 * PETRUS Institutional Provisioning Engine
 * Runs on the customer-owned server after CREATE APPLICATION.
 * Does not upload operational data to HighValue.
 */

import { slugify } from "./company";

export type AccessMode = "local" | "gateway" | "custom_domain";

export interface ProvisionInput {
  companyId: string;
  companyName: string;
  slug: string;
  brandPrimary: string;
  brandAccent: string;
  logoUrl?: string | null;
  modules: string[];
  accessMode: AccessMode;
  publicBaseUrl?: string | null;
  customDomain?: string | null;
  gatewaySlugHint?: string | null;
  roles: { code: string; name: string }[];
  departments: { code: string; name: string }[];
}

export interface AppConfigPackage {
  schemaVersion: "1.0.0";
  product: "PETRUS";
  companyId: string;
  companyName: string;
  slug: string;
  branding: {
    primary: string;
    accent: string;
    logoUrl: string | null;
  };
  modules: string[];
  roles: { code: string; name: string }[];
  departments: { code: string; name: string }[];
  serverBaseUrl: string;
  portalPath: string;
  accessMode: AccessMode;
  gatewaySlug: string | null;
  customDomain: string | null;
  generatedAt: string;
}

export interface ProvisionResult {
  appConfig: AppConfigPackage;
  staffPortalUrl: string;
  adminUrl: string;
  downloadConfigUrl: string;
  gatewaySlug: string | null;
  publicBaseUrl: string;
}

function stripTrailingSlash(u: string): string {
  return u.replace(/\/+$/, "");
}

export function buildGatewaySlug(name: string, hint?: string | null): string {
  const base = slugify(hint || name).slice(0, 48) || "institution";
  return base.replace(/^-+|-+$/g, "") || "institution";
}

/**
 * Resolve staff-facing public base URL.
 */
export function resolvePublicBaseUrl(input: {
  accessMode: AccessMode;
  publicBaseUrl?: string | null;
  customDomain?: string | null;
  gatewaySlug?: string | null;
}): string {
  if (input.publicBaseUrl?.trim()) {
    return stripTrailingSlash(input.publicBaseUrl.trim());
  }

  if (input.accessMode === "gateway" && input.gatewaySlug) {
    const zone =
      process.env.PETRUS_GATEWAY_ZONE || "petrus.highvaluesolutions.net";
    return `https://${input.gatewaySlug}.${zone}`;
  }

  if (input.accessMode === "custom_domain" && input.customDomain) {
    const d = input.customDomain.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    return `https://${d}`;
  }

  return stripTrailingSlash(
    process.env.APP_BASE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000"
  );
}

export function buildAppConfigPackage(
  input: ProvisionInput,
  resolved: { publicBaseUrl: string; gatewaySlug: string | null }
): AppConfigPackage {
  return {
    schemaVersion: "1.0.0",
    product: "PETRUS",
    companyId: input.companyId,
    companyName: input.companyName,
    slug: input.slug,
    branding: {
      primary: input.brandPrimary,
      accent: input.brandAccent,
      logoUrl: input.logoUrl ?? null,
    },
    modules: input.modules,
    roles: input.roles,
    departments: input.departments,
    serverBaseUrl: resolved.publicBaseUrl,
    portalPath: `/portal/${input.slug}`,
    accessMode: input.accessMode,
    gatewaySlug: resolved.gatewaySlug,
    customDomain: input.customDomain ?? null,
    generatedAt: new Date().toISOString(),
  };
}

export function provisionInstitutionalApp(input: ProvisionInput): ProvisionResult {
  // A gateway slug is meaningful only in gateway mode. Local and
  // customer-domain installations must never imply a HighValue route.
  const gatewaySlug =
    input.accessMode === "gateway"
      ? buildGatewaySlug(input.companyName, input.gatewaySlugHint || input.slug)
      : null;

  const publicBaseUrl = resolvePublicBaseUrl({
    accessMode: input.accessMode,
    publicBaseUrl: input.publicBaseUrl,
    customDomain: input.customDomain,
    gatewaySlug,
  });

  const appConfig = buildAppConfigPackage(input, {
    publicBaseUrl,
    gatewaySlug,
  });

  return {
    appConfig,
    staffPortalUrl: `${publicBaseUrl}/portal/${input.slug}`,
    adminUrl: `${publicBaseUrl}/companies/${input.companyId}`,
    downloadConfigUrl: `${publicBaseUrl}/api/portal/${input.slug}/app-config`,
    gatewaySlug,
    publicBaseUrl,
  };
}
