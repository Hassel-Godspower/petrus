-- PETRUS migration 0005: Portal credentials + device registry
-- Employee portal login (local accounts) and device management foundation.

CREATE TABLE IF NOT EXISTS employee_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  username text NOT NULL,
  password_hash text NOT NULL,
  must_change_password boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  disabled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, username),
  UNIQUE (employee_id)
);

CREATE INDEX IF NOT EXISTS employee_credentials_company_idx
  ON employee_credentials (company_id);

CREATE TABLE IF NOT EXISTS devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  device_key text NOT NULL,
  label text,
  platform text NOT NULL DEFAULT 'web'
    CHECK (platform IN ('web', 'windows', 'android', 'ios', 'pwa', 'other')),
  app_version text,
  user_agent text,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, device_key)
);

CREATE INDEX IF NOT EXISTS devices_employee_idx ON devices (employee_id);
CREATE INDEX IF NOT EXISTS devices_company_active_idx
  ON devices (company_id) WHERE revoked_at IS NULL;

-- Extend portal_sessions if migration 0004 already created the table
ALTER TABLE portal_sessions
  ADD COLUMN IF NOT EXISTS token_hash text,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS device_id uuid REFERENCES devices(id) ON DELETE SET NULL;
