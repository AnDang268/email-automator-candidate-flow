-- ================================================================
-- MIGRATION: Fix Calendar Events Organizer ID
-- ================================================================
-- Purpose: Set organizer_id for existing calendar events
-- Date: 2025-11-15
-- ================================================================

-- Update existing events to set organizer_id from created_by
-- Also populate organizer_name and organizer_email from users table
UPDATE calendar_events ce
SET
  organizer_id = ce.created_by,
  organizer_name = COALESCE(u.full_name, u.email, 'Unknown'),
  organizer_email = u.email
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE ce.created_by IS NOT NULL
  AND ce.organizer_id IS NULL
  AND au.id = ce.created_by;

-- Log the update
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO updated_count
  FROM calendar_events
  WHERE organizer_id IS NOT NULL;

  RAISE NOTICE 'Updated % calendar events with organizer information', updated_count;
END $$;
