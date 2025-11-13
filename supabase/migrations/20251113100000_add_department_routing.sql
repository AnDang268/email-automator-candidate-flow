-- Migration: Add department-specific routing rules
-- Purpose: Allow different interview routing per department

-- Step 1: Add department_id column to interview_routing_rules
ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id);

-- Step 2: Add index for department filtering
CREATE INDEX IF NOT EXISTS idx_interview_routing_rules_department
  ON interview_routing_rules(department_id);

-- Step 3: Update unique constraint to include department_id
-- Drop old constraint
DROP INDEX IF EXISTS idx_interview_routing_rules_stage_active;

-- Create new constraint: unique stage per department per active status
CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_routing_rules_stage_dept_active
  ON interview_routing_rules(stage, department_id)
  WHERE is_active = true;

-- Step 4: Add comment
COMMENT ON COLUMN interview_routing_rules.department_id IS 'Department ID - NULL means applies to all departments (default routing)';

-- Step 5: Update display_order trigger to be department-aware
CREATE OR REPLACE FUNCTION set_default_display_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.display_order IS NULL OR NEW.display_order = 0 THEN
    SELECT COALESCE(MAX(display_order), 0) + 1
    INTO NEW.display_order
    FROM interview_routing_rules
    WHERE is_active = true
      AND (department_id = NEW.department_id OR (department_id IS NULL AND NEW.department_id IS NULL));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Note: Existing data (department_id = NULL) will be treated as default routing for all departments
-- To create department-specific routing:
-- 1. Copy default routing rules for a department
-- 2. Set department_id for those rules
-- 3. Customize as needed

-- Example: Create routing for Department ID 5 (Kho) with 2 rounds only
-- INSERT INTO interview_routing_rules (stage, stage_name, next_stage, requires_interviewer, default_roles, department_id, display_order)
-- VALUES
--   ('screening', 'Sàng lọc CV', 'interview_r1', true, '[]'::jsonb, 5, 1),
--   ('interview_r1', 'Phỏng vấn', 'final_decision', true, '[]'::jsonb, 5, 2),
--   ('final_decision', 'Quyết định', NULL, false, '[]'::jsonb, 5, 3);
