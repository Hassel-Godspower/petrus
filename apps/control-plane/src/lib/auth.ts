/**
 * PETRUS development-only auth guard.
 *
 * Production installations MUST replace this with a customer-operated
 * OIDC provider (Keycloak recommended) and enforce MFA + RBAC.
 *
 * Behaviour:
 * - If PETRUS_DEV_API_TOKEN is unset → open (development convenience).
 * - If set → require matching Bearer token or x-petrus-dev-token header.
 *
 * This is intentionally minimal and will be removed once real IAM is wired.
 */

import { NextRequest, NextResponse } from "next/server";

const DEV_TOKEN = process.env.PETRUS_DEV_API_TOKEN;

export function requireDevAuth(req: NextRequest | Request): NextResponse | null {
  if (!DEV_TOKEN) {
    // Development mode with no token configured — allow through.
    // Log a one-time warning in real deployments via startup health.
    return null;
  }

  const header =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    req.headers.get("x-petrus-dev-token");

  if (header === DEV_TOKEN) {
    return null; // authorised
  }

  return NextResponse.json(
    {
      error: "Unauthorised",
      message:
        "Development API token required. Set PETRUS_DEV_API_TOKEN and send it as Bearer or x-petrus-dev-token.",
    },
    { status: 401 }
  );
}
