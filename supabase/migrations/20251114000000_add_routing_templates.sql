-- Migration: Add routing_templates table for Route-based interview routing
-- Created: 2025-11-14
-- Description: Restructure to support "Route" concept where each route contains multiple rounds

-- Step 1: Create routing_templates table
CREATE TABLE IF NOT EXISTS routing_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  department_id INTEGER REFERENCES departments(id) ON DELETE CASCADE,
  position_pattern TEXT,  -- Pattern to match positions (e.g., 'Marketing%', 'Kho%', etc.)
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Ensure unique route name per department
  CONSTRAINT unique_route_name_per_dept UNIQUE (department_id, name)
);

-- Step 2: Add routing_template_id to interview_routing_rules
ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS routing_template_id UUID REFERENCES routing_templates(id) ON DELETE CASCADE;

-- Step 3: Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_routing_rules_template_id
  ON interview_routing_rules(routing_template_id);

-- Step 4: Update unique constraint to include routing_template_id
-- Drop old constraint first
DROP INDEX IF EXISTS idx_interview_routing_rules_stage_dept_active;

-- Create new constraint: stage must be unique within a routing template
CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_routing_rules_stage_template_active
  ON interview_routing_rules(routing_template_id, stage)
  WHERE is_active = true AND routing_template_id IS NOT NULL;

-- Step 5: Update display_order trigger to be template-aware
CREATE OR REPLACE FUNCTION set_default_display_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.display_order IS NULL OR NEW.display_order = 0 THEN
    -- If part of a routing template, order within that template
    IF NEW.routing_template_id IS NOT NULL THEN
      SELECT COALESCE(MAX(display_order), 0) + 1
      INTO NEW.display_order
      FROM interview_routing_rules
      WHERE routing_template_id = NEW.routing_template_id
        AND is_active = true;
    ELSE
      -- Legacy: order within department
      SELECT COALESCE(MAX(display_order), 0) + 1
      INTO NEW.display_order
      FROM interview_routing_rules
      WHERE is_active = true
        AND (department_id = NEW.department_id OR (department_id IS NULL AND NEW.department_id IS NULL))
        AND routing_template_id IS NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 6: Enable RLS on routing_templates
ALTER TABLE routing_templates ENABLE ROW LEVEL SECURITY;

-- Step 7: Create RLS policies for routing_templates
CREATE POLICY "Allow authenticated users to view routing templates"
  ON routing_templates
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to create routing templates"
  ON routing_templates
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update routing templates"
  ON routing_templates
  FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to delete routing templates"
  ON routing_templates
  FOR DELETE
  TO authenticated
  USING (true);

-- Step 8: Add helpful comments
COMMENT ON TABLE routing_templates IS 'Routing templates contain multiple interview rounds for a specific department';
COMMENT ON COLUMN routing_templates.name IS 'Display name, e.g., "Route tuyển dụng Kho"';
COMMENT ON COLUMN routing_templates.department_id IS 'Which department this route belongs to';
COMMENT ON COLUMN interview_routing_rules.routing_template_id IS 'Link to parent routing template (NULL for legacy standalone rules)';
