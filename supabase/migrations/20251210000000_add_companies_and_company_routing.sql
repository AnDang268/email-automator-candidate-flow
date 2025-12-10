-- Migration: Add company-level routing using existing company_info table
-- Created: 2025-12-10
-- Description: Add company-level routing templates using company_info table

-- Step 1: Add company_id to departments table (references company_info.id which is TEXT)
ALTER TABLE departments
  ADD COLUMN IF NOT EXISTS company_id TEXT REFERENCES company_info(id) ON DELETE SET NULL;

-- Step 2: Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_departments_company_id ON departments(company_id);

-- Step 3: Add company_id to routing_templates table
-- Routing templates can belong to either:
-- - A company (company-wide routing, department_id is NULL)
-- - A department within a company (department_id is NOT NULL, company_id can be derived from department)
ALTER TABLE routing_templates
  ADD COLUMN IF NOT EXISTS company_id TEXT REFERENCES company_info(id) ON DELETE CASCADE;

-- Step 4: Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_routing_templates_company_id ON routing_templates(company_id);

-- Step 5: Update unique constraint for routing templates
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

-- Step 6: Update existing departments to link to the default company
UPDATE departments
SET company_id = 'company-default-001'
WHERE company_id IS NULL;

-- Step 7: Add helpful comments
COMMENT ON COLUMN departments.company_id IS 'Which company this department belongs to (references company_info.id)';
COMMENT ON COLUMN routing_templates.company_id IS 'Company-level routing (if department_id is NULL) or derived from department (references company_info.id)';

-- Step 8: Create function to auto-set company_id in routing_templates based on department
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

-- Step 9: Create trigger to auto-set company_id
DROP TRIGGER IF EXISTS set_routing_template_company_trigger ON routing_templates;
CREATE TRIGGER set_routing_template_company_trigger
  BEFORE INSERT OR UPDATE ON routing_templates
  FOR EACH ROW
  EXECUTE FUNCTION set_routing_template_company();
