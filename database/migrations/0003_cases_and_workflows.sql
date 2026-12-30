-- PETRUS migration 0003: Case management + workflow foundation
-- Engine-agnostic system of record. Temporal/Flowable store execution state;
-- business cases and audit live in customer PostgreSQL.

CREATE TABLE IF NOT EXISTS cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  reference_number text NOT NULL,
  case_type text NOT NULL,
  -- complaint | leave | purchase_requisition | maintenance | lab_approval | document_approval | other
  classification text,
  priority text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN (
      'draft', 'submitted', 'in_review', 'pending_approval',
      'approved', 'rejected', 'escalated', 'closed', 'cancelled'
    )),
  subject text NOT NULL,
  description text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  workflow_engine text NOT NULL DEFAULT 'temporal'
    CHECK (workflow_engine IN ('temporal', 'flowable', 'none')),
  workflow_id text,
  workflow_run_id text,
  workflow_version text NOT NULL DEFAULT '1.0.0',
  originator_employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  assignee_employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  facility_id uuid REFERENCES facilities(id) ON DELETE SET NULL,
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  due_at timestamptz,
  submitted_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, reference_number)
);

CREATE INDEX IF NOT EXISTS cases_company_status_idx ON cases (company_id, status);
CREATE INDEX IF NOT EXISTS cases_company_type_idx ON cases (company_id, case_type);
CREATE INDEX IF NOT EXISTS cases_assignee_idx ON cases (assignee_employee_id);
CREATE INDEX IF NOT EXISTS cases_workflow_run_idx ON cases (workflow_run_id);

CREATE TABLE IF NOT EXISTS case_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  actor text NOT NULL,
  action text NOT NULL,
  -- submitted | assigned | commented | approved | rejected | escalated | closed | workflow_signal
  from_status text,
  to_status text,
  comment text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS case_events_case_time_idx ON case_events (case_id, occurred_at);

CREATE TABLE IF NOT EXISTS workflow_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  -- null company_id = system/global template
  key text NOT NULL,
  name text NOT NULL,
  engine text NOT NULL DEFAULT 'temporal'
    CHECK (engine IN ('temporal', 'flowable', 'activepieces', 'none')),
  version text NOT NULL DEFAULT '1.0.0',
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'deprecated', 'draft')),
  definition jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- temporal workflow name, flowable process key, or activepieces flow id
  external_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, key, version)
);

CREATE INDEX IF NOT EXISTS workflow_definitions_key_idx ON workflow_definitions (key, status);
