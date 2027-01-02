/**
 * Development/setup API token guard.
 *
 * Local development may run without a token. Production fails closed unless a
 * customer-configured setup token is present. Customer OIDC will replace this
 * transitional setup path in a later identity phase.
 */
import { NextRequest, NextResponse } from "next/server";

const DEV_TOKEN = process.env.PETRUS_DEV_API_TOKEN;

export function requireDevAuth(req: NextRequest | Request): NextResponse | null {
  if (!DEV_TOKEN && process.env.NODE_ENV !== "production") return null;

  const header =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    req.headers.get("x-petrus-dev-token");

  if (DEV_TOKEN && header === DEV_TOKEN) return null;

  return NextResponse.json(
    {
      error: "Authentication required",
      message: DEV_TOKEN
        ? "A valid PETRUS setup token is required for this operation."
        : "Configure PETRUS_DEV_API_TOKEN for protected setup operations, or use the customer identity provider when enabled.",
    },
    { status: 401 }
  );
}
