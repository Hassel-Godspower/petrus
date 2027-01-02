-- PETRUS migration 0007: versioned workflow definition lifecycle.
-- Existing workflow_definitions are retained; this migration extends their contract.

ALTER TABLE workflow_definitions
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS created_by text,
  ADD COLUMN IF NOT EXISTS published_at timestamptz;

ALTER TABLE workflow_definitions
  DROP CONSTRAINT IF EXISTS workflow_definitions_status_check;

ALTER TABLE workflow_definitions
  ADD CONSTRAINT workflow_definitions_status_check
  CHECK (status IN ('draft', 'published', 'archived', 'active', 'deprecated'));

-- Legacy active/deprecated rows remain readable. New definitions use draft/published/archived.
CREATE INDEX IF NOT EXISTS workflow_definitions_company_updated_idx
  ON workflow_definitions (company_id, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS workflow_definitions_scope_key_version_uq
  ON workflow_definitions (COALESCE(company_id, '00000000-0000-0000-0000-000000000000'::uuid), key, version);
