-- PETRUS migration 0006: Portal session hardening.
-- Additive and safe to re-run. Tokens are stored only as SHA-256 hashes.

CREATE UNIQUE INDEX IF NOT EXISTS portal_sessions_token_hash_uq
  ON portal_sessions (token_hash)
  WHERE token_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS portal_sessions_active_expiry_idx
  ON portal_sessions (company_id, expires_at)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS portal_sessions_device_idx
  ON portal_sessions (device_id)
  WHERE device_id IS NOT NULL;

-- The first local credential created for each institution is the bootstrap
-- administrator. Backfill its role only; do not elevate later employee accounts.
WITH first_credential AS (
  SELECT DISTINCT ON (ec.company_id)
    ec.company_id, ec.employee_id
  FROM employee_credentials ec
  ORDER BY ec.company_id, ec.created_at ASC, ec.id ASC
)
UPDATE employees e
SET role_id = cr.id, updated_at = now()
FROM first_credential fc
JOIN company_roles cr
  ON cr.company_id = fc.company_id AND cr.code = 'company_admin'
WHERE e.id = fc.employee_id
  AND e.company_id = fc.company_id
  AND e.role_id IS NULL;
