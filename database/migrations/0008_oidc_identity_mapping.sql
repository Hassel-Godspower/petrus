-- PETRUS migration 0008: issuer-aware external identity mapping.
ALTER TABLE users ADD COLUMN IF NOT EXISTS external_issuer text;
CREATE UNIQUE INDEX IF NOT EXISTS users_company_external_identity_uq
  ON users (company_id, external_issuer, external_subject)
  WHERE external_issuer IS NOT NULL AND external_subject IS NOT NULL;
CREATE INDEX IF NOT EXISTS users_company_external_subject_idx
  ON users (company_id, external_subject)
  WHERE external_subject IS NOT NULL;
