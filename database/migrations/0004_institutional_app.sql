-- PETRUS migration 0004: Institutional application + portal access
-- Supports CREATE APPLICATION success: staff URL, access mode, app config package.

ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS public_base_url text,
  ADD COLUMN IF NOT EXISTS access_mode text NOT NULL DEFAULT 'local'
    CHECK (access_mode IN ('local', 'gateway', 'custom_domain')),
  ADD COLUMN IF NOT EXISTS gateway_slug text,
  ADD COLUMN IF NOT EXISTS custom_domain text,
  ADD COLUMN IF NOT EXISTS portal_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS app_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_by_label text;

CREATE UNIQUE INDEX IF NOT EXISTS companies_gateway_slug_uq
  ON companies (gateway_slug) WHERE gateway_slug IS NOT NULL;

CREATE TABLE IF NOT EXISTS institutional_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  package_version text NOT NULL DEFAULT '1.0.0',
  -- Signed-ready config employees/clients download (no DB secrets)
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'deprecated', 'draft')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, package_version)
);

CREATE INDEX IF NOT EXISTS institutional_apps_company_idx
  ON institutional_apps (company_id);

CREATE TABLE IF NOT EXISTS portal_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  device_label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
