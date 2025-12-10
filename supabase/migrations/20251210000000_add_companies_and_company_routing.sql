-- Migration: Add companies table and company-level routing
-- Created: 2025-12-10
-- Description: Add multi-company support with company-level routing templates

-- Step 1: Create companies table
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR NOT NULL UNIQUE,
  name TEXT NOT NULL,
  full_name TEXT,
  tax_code VARCHAR,
  address TEXT,
  phone VARCHAR,
  email VARCHAR,
  website VARCHAR,
  logo_url TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 2: Add company_id to departments table
ALTER TABLE departments
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE SET NULL;

-- Step 3: Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_departments_company_id ON departments(company_id);

-- Step 4: Add company_id to routing_templates table
-- Routing templates can belong to either:
-- - A company (company-wide routing, department_id is NULL)
-- - A department within a company (department_id is NOT NULL, company_id can be derived from department)
ALTER TABLE routing_templates
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

-- Step 5: Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_routing_templates_company_id ON routing_templates(company_id);

-- Step 6: Update unique constraint for routing templates
-- Drop old constraint
ALTER TABLE routing_templates
  DROP CONSTRAINT IF EXISTS unique_route_name_per_dept;

-- Create new constraint: name must be unique within company or department
-- For company-level routes (department_id is NULL)
CREATE UNIQUE INDEX IF NOT EXISTS idx_routing_templates_name_company
  ON routing_templates(company_id, name)
  WHERE department_id IS NULL AND company_id IS NOT NULL;

-- For department-level routes (department_id is NOT NULL)
CREATE UNIQUE INDEX IF NOT EXISTS idx_routing_templates_name_dept
  ON routing_templates(department_id, name)
  WHERE department_id IS NOT NULL;

-- Step 7: Enable RLS on companies table
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Step 8: Create RLS policies for companies
CREATE POLICY "Allow authenticated users to view companies"
  ON companies
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to create companies"
  ON companies
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update companies"
  ON companies
  FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to delete companies"
  ON companies
  FOR DELETE
  TO authenticated
  USING (true);

-- Step 9: Insert default company from company_info
INSERT INTO companies (id, code, name, full_name, tax_code, address, phone, email, website, logo_url, is_active)
SELECT
  gen_random_uuid(),
  'KTT',
  company_name,
  company_full_name,
  company_tax_code,
  company_address,
  company_phone,
  company_email,
  company_website,
  company_logo_url,
  is_active
FROM company_info
WHERE id = 'company-default-001'
ON CONFLICT (code) DO NOTHING;

-- Step 10: Update existing departments to link to the default company
UPDATE departments
SET company_id = (SELECT id FROM companies WHERE code = 'KTT' LIMIT 1)
WHERE company_id IS NULL;

-- Step 11: Add helpful comments
COMMENT ON TABLE companies IS 'Multi-company support table';
COMMENT ON COLUMN companies.code IS 'Unique company code (e.g., KTT, ABC)';
COMMENT ON COLUMN companies.name IS 'Company short name';
COMMENT ON COLUMN companies.full_name IS 'Company full legal name';
COMMENT ON COLUMN departments.company_id IS 'Which company this department belongs to';
COMMENT ON COLUMN routing_templates.company_id IS 'Company-level routing (if department_id is NULL) or derived from department';

-- Step 12: Create function to auto-set company_id in routing_templates based on department
CREATE OR REPLACE FUNCTION set_routing_template_company()
RETURNS TRIGGER AS $$
BEGIN
  -- If department_id is set, get company_id from department
  IF NEW.department_id IS NOT NULL THEN
    SELECT company_id INTO NEW.company_id
    FROM departments
    WHERE id = NEW.department_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 13: Create trigger to auto-set company_id
DROP TRIGGER IF EXISTS set_routing_template_company_trigger ON routing_templates;
CREATE TRIGGER set_routing_template_company_trigger
  BEFORE INSERT OR UPDATE ON routing_templates
  FOR EACH ROW
  EXECUTE FUNCTION set_routing_template_company();
