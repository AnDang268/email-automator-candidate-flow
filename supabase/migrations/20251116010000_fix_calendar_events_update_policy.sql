-- ================================================================
-- MIGRATION: Fix Calendar Events Update Policy
-- ================================================================
-- Purpose: Allow users to update events they created OR organized
-- Issue: Update fails silently when organizer_id is NULL or different from created_by
-- Date: 2025-11-16
-- ================================================================

-- 1. DROP EXISTING UPDATE POLICY
-- ================================

DROP POLICY IF EXISTS calendar_events_update_policy ON calendar_events;


-- 2. CREATE NEW UPDATE POLICY
-- =============================
-- Allow updates if user is organizer OR created_by

CREATE POLICY calendar_events_update_policy ON calendar_events
  FOR UPDATE
  TO authenticated
  USING (
    organizer_id = auth.uid()
    OR created_by = auth.uid()
  );

COMMENT ON POLICY calendar_events_update_policy ON calendar_events IS
  'Allow users to update events they organize or created';


-- 3. ALSO FIX DELETE POLICY FOR CONSISTENCY
-- ==========================================

DROP POLICY IF EXISTS calendar_events_delete_policy ON calendar_events;

CREATE POLICY calendar_events_delete_policy ON calendar_events
  FOR DELETE
  TO authenticated
  USING (
    organizer_id = auth.uid()
    OR created_by = auth.uid()
  );

COMMENT ON POLICY calendar_events_delete_policy ON calendar_events IS
  'Allow users to delete events they organize or created';


-- 4. ENSURE organizer_id IS SET FOR EXISTING EVENTS
-- ==================================================

UPDATE calendar_events
SET organizer_id = created_by
WHERE organizer_id IS NULL
  AND created_by IS NOT NULL;


-- 5. VERIFICATION
-- ================

DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO updated_count
  FROM calendar_events
  WHERE organizer_id IS NULL AND created_by IS NOT NULL;

  RAISE NOTICE '';
  RAISE NOTICE '✅ Calendar Events Update Policy Migration Completed';
  RAISE NOTICE '';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ Update policy now allows organizer OR creator to update';
  RAISE NOTICE '  ✓ Delete policy now allows organizer OR creator to delete';
  RAISE NOTICE '  ✓ Events without organizer_id: %', updated_count;
  RAISE NOTICE '';
END $$;
