-- PETRUS migration 0011: enterprise role catalogue and access administration
ALTER TABLE company_roles ADD COLUMN IF NOT EXISTS is_system boolean NOT NULL DEFAULT false;
ALTER TABLE company_roles ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
UPDATE company_roles
SET permissions = (SELECT jsonb_agg(DISTINCT permission)
  FROM jsonb_array_elements_text(COALESCE(company_roles.permissions,'[]'::jsonb) || '["access:manage","role:read"]'::jsonb) AS x(permission)),
  updated_at=now()
WHERE code='company_admin';
WITH templates(code,name,permissions) AS (VALUES
('ceo','Chief Executive Officer','["dashboard:read","reports:read","reports:enterprise","facility:read","workforce:read","approvals:read","audit:read"]'::jsonb),
('executive','Executive','["dashboard:read","reports:read","reports:enterprise","facility:read","workforce:read","approvals:read"]'::jsonb),
('department_manager','Department Manager','["dashboard:read","reports:read","reports:department","workforce:read","workforce:manage","workflow:read","workflow:manage","approvals:manage"]'::jsonb),
('supervisor','Supervisor','["dashboard:read","workforce:read","attendance:read","tasks:read","tasks:verify","approvals:manage"]'::jsonb),
('hr_manager','HR Manager','["dashboard:read","workforce:read","workforce:manage","attendance:read","attendance:manage","reports:workforce"]'::jsonb),
('hse_officer','HSE Officer','["dashboard:read","hse:read","hse:manage","safety:read","safety:manage","reports:hse"]'::jsonb),
('finance_officer','Finance Officer','["dashboard:read","finance:read","finance:manage","approvals:read","reports:finance"]'::jsonb),
('it_administrator','IT Administrator','["dashboard:read","identity:read","identity:manage","device:read","device:manage","system:read"]'::jsonb),
('employee','Employee','["profile:self","attendance:self","tasks:self","documents:self"]'::jsonb),
('auditor','Auditor','["audit:read","reports:read"]'::jsonb))
INSERT INTO company_roles(company_id,name,code,permissions,is_system)
SELECT c.id,t.name,t.code,t.permissions,true FROM companies c CROSS JOIN templates t
WHERE NOT EXISTS(SELECT 1 FROM company_roles r WHERE r.company_id=c.id AND r.code=t.code);
UPDATE company_roles SET is_system=true WHERE code IN ('company_admin','management','hr_manager','facility_manager','employee','auditor','ceo','executive','department_manager','supervisor','hse_officer','finance_officer','it_administrator');
