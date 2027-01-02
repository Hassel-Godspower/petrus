-- PETRUS migration 0009: short-lived, one-time OIDC authorization transactions.
-- PKCE verifier and nonce remain server-side; state is stored only as a SHA-256 hash.
CREATE TABLE IF NOT EXISTS oidc_authorization_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  state_hash text NOT NULL UNIQUE,
  nonce text NOT NULL,
  code_verifier text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS oidc_authorization_transactions_expiry_idx
  ON oidc_authorization_transactions (expires_at);
