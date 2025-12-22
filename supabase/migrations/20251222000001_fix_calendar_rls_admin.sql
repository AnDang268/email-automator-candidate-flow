-- ================================================================
-- MIGRATION: Fix Calendar Permissions (Enable Admin Override)
-- ================================================================
-- Purpose: Resolve "Permission denied" error by allowing Admins to update/delete ANY event.
--          Also ensures standard users can update events they created or organized.

-- 1. DROP EXISTING POLICIES
DROP POLICY IF EXISTS calendar_events_update_policy ON calendar_events;
DROP POLICY IF EXISTS calendar_events_delete_policy ON calendar_events;

-- 2. CREATE NEW UPDATE POLICY (Organizer OR Creator OR Admin)
CREATE POLICY calendar_events_update_policy ON calendar_events
  FOR UPDATE
  TO authenticated
  USING (
    organizer_id = auth.uid()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- 3. CREATE NEW DELETE POLICY (Organizer OR Creator OR Admin)
CREATE POLICY calendar_events_delete_policy ON calendar_events
  FOR DELETE
  TO authenticated
  USING (
    organizer_id = auth.uid()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

COMMENT ON POLICY calendar_events_update_policy ON calendar_events IS
  'Allow updates by organizer, creator, or admin';

COMMENT ON POLICY calendar_events_delete_policy ON calendar_events IS
  'Allow deletes by organizer, creator, or admin';
