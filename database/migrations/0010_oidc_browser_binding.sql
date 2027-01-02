-- PETRUS migration 0010: bind OIDC authorization transactions to the initiating browser.
-- Existing pending transactions are intentionally invalidated during this security upgrade.
DELETE FROM oidc_authorization_transactions;
ALTER TABLE oidc_authorization_transactions
  ADD COLUMN IF NOT EXISTS browser_binding_hash text;
ALTER TABLE oidc_authorization_transactions
  ALTER COLUMN browser_binding_hash SET NOT NULL;
CREATE INDEX IF NOT EXISTS oidc_authorization_transactions_browser_binding_idx
  ON oidc_authorization_transactions (browser_binding_hash);
