-- ================================================================
-- Quick Fix: Update organizer_id for existing calendar events
-- ================================================================
-- Run this in Supabase Dashboard > SQL Editor
-- ================================================================

-- Update existing events to set organizer_id from created_by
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

-- Show results
SELECT
  COUNT(*) as total_events_with_organizer
FROM calendar_events
WHERE organizer_id IS NOT NULL;

-- Show your events
SELECT
  id,
  title,
  event_type,
  start_date,
  organizer_id,
  organizer_name,
  created_at
FROM calendar_events
ORDER BY created_at DESC
LIMIT 20;
