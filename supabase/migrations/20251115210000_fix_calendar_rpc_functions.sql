-- ================================================================
-- MIGRATION: Fix Calendar RPC Functions
-- ================================================================
-- Purpose: Fix function signatures to match TypeScript service calls
-- Date: 2025-11-15
-- ================================================================

-- 1. FIX is_room_available FUNCTION
-- ==================================

DROP FUNCTION IF EXISTS is_room_available(UUID, DATE, TIME, TIME);

CREATE OR REPLACE FUNCTION is_room_available(
  p_room_id UUID,
  p_start_date DATE,
  p_start_time TIME,
  p_end_date DATE,
  p_end_time TIME,
  p_exclude_event_id UUID DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  conflict_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO conflict_count
  FROM calendar_events
  WHERE
    meeting_room_id = p_room_id
    AND status != 'cancelled'
    AND (
      -- Check if date ranges overlap
      (start_date, end_date) OVERLAPS (p_start_date, p_end_date)
    )
    AND (
      -- Check if time ranges overlap
      (start_time, end_time) OVERLAPS (p_start_time, p_end_time)
    )
    AND (p_exclude_event_id IS NULL OR id != p_exclude_event_id);

  RETURN conflict_count = 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION is_room_available IS
  'Check if a meeting room is available for a given date and time range';


-- 2. VERIFY get_accessible_calendar_events FUNCTION EXISTS
-- ==========================================================

-- This function should exist from migration 20251115120000_add_calendar_sharing.sql
-- Just verify it exists and has correct permissions

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE proname = 'get_accessible_calendar_events'
  ) THEN
    RAISE EXCEPTION 'Function get_accessible_calendar_events does not exist. Please run migration 20251115120000_add_calendar_sharing.sql first.';
  ELSE
    RAISE NOTICE '✅ Function get_accessible_calendar_events exists';
  END IF;
END $$;


-- 3. ENSURE google_calendar_config TABLE EXISTS WITH PROPER RLS
-- ==============================================================

-- Table should exist from migration 20251115000003_add_calendar_management_module.sql
-- Verify and ensure proper RLS policies

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename = 'google_calendar_config'
  ) THEN
    RAISE EXCEPTION 'Table google_calendar_config does not exist. Please run migration 20251115000003_add_calendar_management_module.sql first.';
  ELSE
    RAISE NOTICE '✅ Table google_calendar_config exists';
  END IF;
END $$;

-- Ensure RLS is enabled
ALTER TABLE google_calendar_config ENABLE ROW LEVEL SECURITY;

-- Drop old policy if exists and recreate
DROP POLICY IF EXISTS google_calendar_config_all_policy ON google_calendar_config;

-- Policy: Users can only access their own config
CREATE POLICY google_calendar_config_select_policy ON google_calendar_config
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY google_calendar_config_insert_policy ON google_calendar_config
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY google_calendar_config_update_policy ON google_calendar_config
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY google_calendar_config_delete_policy ON google_calendar_config
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());


-- 4. ENSURE meeting_rooms TABLE HAS CORRECT STRUCTURE
-- ====================================================

-- Verify is_available column exists (not is_active)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'meeting_rooms'
    AND column_name = 'is_available'
  ) THEN
    RAISE EXCEPTION 'Column meeting_rooms.is_available does not exist';
  ELSE
    RAISE NOTICE '✅ Column meeting_rooms.is_available exists';
  END IF;
END $$;


-- 5. GRANT PERMISSIONS
-- =====================

GRANT EXECUTE ON FUNCTION is_room_available TO authenticated;
GRANT EXECUTE ON FUNCTION get_accessible_calendar_events TO authenticated;


-- 6. VERIFICATION
-- ================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ Calendar RPC Functions Migration Completed';
  RAISE NOTICE '';
  RAISE NOTICE 'Fixed Issues:';
  RAISE NOTICE '  ✓ is_room_available function signature updated';
  RAISE NOTICE '  ✓ google_calendar_config RLS policies recreated';
  RAISE NOTICE '  ✓ meeting_rooms.is_available column verified';
  RAISE NOTICE '  ✓ get_accessible_calendar_events function verified';
  RAISE NOTICE '';
END $$;
