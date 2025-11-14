-- Migration: Link candidates to routing templates and make stages dynamic
-- Created: 2025-11-14
-- Description: Add routing_template_id to candidates and remove hardcoded stage constraints

-- Step 1: Add routing_template_id to candidates table
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS routing_template_id UUID REFERENCES routing_templates(id) ON DELETE SET NULL;

-- Step 2: Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_candidates_routing_template
  ON candidates(routing_template_id);

-- Step 3: Remove the hardcoded CHECK constraint on current_stage (if exists)
-- This allows dynamic stages from routing templates
DO $$
BEGIN
  -- Check if current_stage column exists before modifying it
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'candidates'
    AND column_name = 'current_stage'
  ) THEN
    -- Drop constraint if exists
    ALTER TABLE candidates DROP CONSTRAINT IF EXISTS candidates_current_stage_check;

    -- Change column type to allow dynamic stages
    ALTER TABLE candidates ALTER COLUMN current_stage TYPE VARCHAR(50);

    RAISE NOTICE 'Updated current_stage column to support dynamic stages';
  ELSE
    RAISE NOTICE 'Column current_stage does not exist, skipping...';
  END IF;
END $$;

-- Step 5: Add routing_template_id to applications table (optional, for future use)
ALTER TABLE applications
ADD COLUMN IF NOT EXISTS routing_template_id UUID REFERENCES routing_templates(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_applications_routing_template
  ON applications(routing_template_id);

-- Step 6: Create helper function to get routing template for a candidate
CREATE OR REPLACE FUNCTION get_candidate_routing_template(candidate_uuid UUID)
RETURNS TABLE (
  template_id UUID,
  template_name TEXT,
  template_description TEXT,
  department_id INTEGER
) AS $$
BEGIN
  -- Try to get routing template directly from candidate
  RETURN QUERY
  SELECT
    rt.id,
    rt.name,
    rt.description,
    rt.department_id
  FROM candidates c
  LEFT JOIN routing_templates rt ON c.routing_template_id = rt.id
  WHERE c.id = candidate_uuid AND rt.is_active = true;

  -- If not found, try to get from the most recent application
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT
      rt.id,
      rt.name,
      rt.description,
      rt.department_id
    FROM applications a
    LEFT JOIN routing_templates rt ON a.routing_template_id = rt.id
    WHERE a.candidate_id = candidate_uuid AND rt.is_active = true
    ORDER BY a.created_at DESC
    LIMIT 1;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Create helper function to get interview rounds for a routing template
CREATE OR REPLACE FUNCTION get_routing_template_rounds(template_uuid UUID)
RETURNS TABLE (
  stage VARCHAR(50),
  stage_name TEXT,
  next_stage VARCHAR(50),
  display_order INTEGER,
  requires_interviewer BOOLEAN,
  is_final_stage BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    irr.stage::VARCHAR(50),
    irr.stage_name,
    irr.next_stage::VARCHAR(50),
    irr.display_order,
    irr.requires_interviewer,
    irr.is_final_stage
  FROM interview_routing_rules irr
  WHERE irr.routing_template_id = template_uuid
    AND irr.is_active = true
  ORDER BY irr.display_order ASC;
END;
$$ LANGUAGE plpgsql;

-- Step 8: Add comments
COMMENT ON COLUMN candidates.routing_template_id IS 'Link to the routing template that defines this candidate''s interview rounds';
COMMENT ON COLUMN applications.routing_template_id IS 'Link to the routing template for this application (can override candidate default)';
COMMENT ON FUNCTION get_candidate_routing_template IS 'Get the routing template for a candidate (from candidate or most recent application)';
COMMENT ON FUNCTION get_routing_template_rounds IS 'Get all interview rounds for a routing template in order';

-- Step 9: Migrate existing candidates to use default routing template (if exists)
-- This is optional - you can set a default routing template for existing candidates
-- For now, we'll leave them as NULL and let the UI handle it with fallback logic
