-- Migration: Make interview rounds dynamic and configurable
-- Purpose: Remove hardcoded stage constraints and allow dynamic round management

-- Step 1: Drop the existing CHECK constraint on stage column
ALTER TABLE interview_routing_rules
  DROP CONSTRAINT IF EXISTS interview_routing_rules_stage_check;

-- Step 2: Drop the CHECK constraint on next_stage column
ALTER TABLE interview_routing_rules
  DROP CONSTRAINT IF EXISTS interview_routing_rules_next_stage_check;

-- Step 3: Add display_order column for custom ordering
ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Step 4: Update display_order for existing records
UPDATE interview_routing_rules
SET display_order = CASE stage
  WHEN 'screening' THEN 1
  WHEN 'interview_r1' THEN 2
  WHEN 'interview_r2' THEN 3
  WHEN 'final_decision' THEN 4
  ELSE 999
END
WHERE display_order = 0;

-- Step 5: Create index on display_order for performance
CREATE INDEX IF NOT EXISTS idx_interview_routing_rules_display_order
  ON interview_routing_rules(display_order);

-- Step 6: Update the unique constraint to allow multiple stages with same name
-- but different IDs (in case user wants to delete and recreate)
ALTER TABLE interview_routing_rules
  DROP CONSTRAINT IF EXISTS interview_routing_rules_stage_key;

-- Step 7: Add a new unique constraint on stage that can be nullable for deleted records
-- This allows stage reuse after deletion
CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_routing_rules_stage_active
  ON interview_routing_rules(stage)
  WHERE is_active = true;

-- Step 8: Add column to track if this is a final stage (no next stage)
ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS is_final_stage BOOLEAN DEFAULT false;

-- Step 9: Update existing records to mark final stage
UPDATE interview_routing_rules
SET is_final_stage = true
WHERE next_stage IS NULL;

-- Step 10: Add RLS policy for inserting new rounds (HR admins only)
DROP POLICY IF EXISTS "Allow HR admins to insert routing rules" ON interview_routing_rules;
CREATE POLICY "Allow HR admins to insert routing rules"
  ON interview_routing_rules
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'role') IN ('admin', 'hr_admin', 'hr_manager')
  );

-- Step 11: Add RLS policy for deleting rounds (HR admins only)
DROP POLICY IF EXISTS "Allow HR admins to delete routing rules" ON interview_routing_rules;
CREATE POLICY "Allow HR admins to delete routing rules"
  ON interview_routing_rules
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() ->> 'role') IN ('admin', 'hr_admin', 'hr_manager')
  );

-- Step 12: Update comments
COMMENT ON COLUMN interview_routing_rules.stage IS 'Interview stage identifier - can be any string value (no longer constrained to fixed values)';
COMMENT ON COLUMN interview_routing_rules.display_order IS 'Order in which stages are displayed (lower = earlier)';
COMMENT ON COLUMN interview_routing_rules.is_final_stage IS 'Whether this is a final stage with no next stage';

-- Step 13: Create function to auto-update display_order when new rounds are added
CREATE OR REPLACE FUNCTION set_default_display_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.display_order IS NULL OR NEW.display_order = 0 THEN
    SELECT COALESCE(MAX(display_order), 0) + 1
    INTO NEW.display_order
    FROM interview_routing_rules
    WHERE is_active = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 14: Create trigger to auto-set display_order
DROP TRIGGER IF EXISTS trigger_set_default_display_order ON interview_routing_rules;
CREATE TRIGGER trigger_set_default_display_order
  BEFORE INSERT ON interview_routing_rules
  FOR EACH ROW
  EXECUTE FUNCTION set_default_display_order();

-- Step 15: Grant necessary permissions
GRANT INSERT, DELETE ON interview_routing_rules TO authenticated;

-- Note: Existing data is preserved
-- Users can now:
-- 1. Add new interview rounds with custom stage names
-- 2. Delete rounds (soft delete by setting is_active = false, or hard delete)
-- 3. Reorder rounds using display_order
-- 4. Configure any number of rounds (not limited to 4)
