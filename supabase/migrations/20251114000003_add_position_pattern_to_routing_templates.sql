-- Migration: Add position_pattern to routing_templates
-- Purpose: Allow routing templates to match based on position name

-- Add position_pattern column
ALTER TABLE routing_templates
ADD COLUMN IF NOT EXISTS position_pattern TEXT;

-- Add index for faster position-based lookups
CREATE INDEX IF NOT EXISTS idx_routing_templates_position_pattern
  ON routing_templates(position_pattern) WHERE position_pattern IS NOT NULL;

-- Add comments
COMMENT ON COLUMN routing_templates.position_pattern IS 'Pattern to match position names (e.g., ''Marketing%'', ''%Kho%'', ''IT%''). NULL means match by department only.';

-- Update existing templates with position patterns based on their names
UPDATE routing_templates
SET position_pattern = CASE
  WHEN name ILIKE '%kho%' THEN '%kho%'
  WHEN name ILIKE '%IT%' OR name ILIKE '%công nghệ%' THEN '%IT%'
  WHEN name ILIKE '%marketing%' THEN '%marketing%'
  WHEN name ILIKE '%sales%' OR name ILIKE '%bán hàng%' THEN '%sales%'
  WHEN name ILIKE '%HR%' OR name ILIKE '%nhân sự%' THEN '%HR%'
  ELSE NULL
END
WHERE position_pattern IS NULL;

-- Specifically ensure Marketing template has correct pattern
UPDATE routing_templates
SET position_pattern = '%marketing%'
WHERE name = 'Route tuyển dụng Marketing' AND position_pattern IS NULL;

-- Summary
DO $$
DECLARE
  with_pattern_count INTEGER;
  total_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO with_pattern_count FROM routing_templates WHERE position_pattern IS NOT NULL;
  SELECT COUNT(*) INTO total_count FROM routing_templates;

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE 'Added position_pattern to routing_templates:';
  RAISE NOTICE '  - Templates with position pattern: % / %', with_pattern_count, total_count;
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
END $$;
