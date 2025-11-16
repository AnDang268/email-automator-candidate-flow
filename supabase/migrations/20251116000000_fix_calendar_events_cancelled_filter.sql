-- ================================================================
-- MIGRATION: Fix Calendar Events Cancelled Filter
-- ================================================================
-- Purpose: Update RPC function to exclude cancelled events
-- Date: 2025-11-16
-- Issue: Deleted events (status='cancelled') still showing after reload
-- ================================================================

-- 1. UPDATE get_accessible_calendar_events FUNCTION
-- ==================================================
-- Add filter to exclude cancelled events

CREATE OR REPLACE FUNCTION get_accessible_calendar_events(
  user_uuid UUID,
  start_date_param DATE,
  end_date_param DATE
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  event_type VARCHAR(50),
  start_date DATE,
  start_time TIME,
  end_date DATE,
  end_time TIME,
  all_day BOOLEAN,
  location TEXT,
  location_type VARCHAR(30),
  meeting_link TEXT,
  meeting_room_id UUID,
  organizer_id UUID,
  organizer_name TEXT,
  organizer_email TEXT,
  attendees JSONB,
  status VARCHAR(20),
  visibility VARCHAR(20),
  notes TEXT,
  tags TEXT[],
  related_entity_type VARCHAR(50),
  related_entity_id UUID,
  interview_schedule_id UUID,
  candidate_id UUID,
  application_id UUID,
  google_calendar_id TEXT,
  google_event_id TEXT,
  sync_status VARCHAR(20),
  reminders JSONB,
  is_recurring BOOLEAN,
  recurrence_rule TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  access_level TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    e.*,
    CASE
      WHEN e.organizer_id = user_uuid THEN 'owner'
      WHEN e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text)) THEN 'attendee'
      WHEN EXISTS (
        SELECT 1 FROM calendar_shares cs
        WHERE cs.calendar_owner_id = e.organizer_id
          AND cs.shared_with_user_id = user_uuid
          AND cs.status = 'active'
          AND cs.can_view = true
          AND (cs.expires_at IS NULL OR cs.expires_at > NOW())
      ) THEN 'shared'
      WHEN e.visibility = 'public' THEN 'public'
      ELSE 'none'
    END as access_level
  FROM calendar_events e
  WHERE
    e.start_date <= end_date_param
    AND e.end_date >= start_date_param
    -- IMPORTANT: Exclude cancelled events
    AND e.status != 'cancelled'
    AND (
      -- User is organizer
      e.organizer_id = user_uuid

      -- User is attendee
      OR e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text))

      -- Calendar is shared with user
      OR EXISTS (
        SELECT 1 FROM calendar_shares cs
        WHERE cs.calendar_owner_id = e.organizer_id
          AND cs.shared_with_user_id = user_uuid
          AND cs.status = 'active'
          AND cs.can_view = true
          AND (cs.expires_at IS NULL OR cs.expires_at > NOW())
      )

      -- Event is public
      OR e.visibility = 'public'
    )
  ORDER BY e.start_date, e.start_time;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_accessible_calendar_events IS
  'Returns all calendar events accessible to a user (owned, attended, shared, or public), excluding cancelled events';


-- 2. UPDATE get_user_calendar_events FUNCTION
-- =============================================
-- Also update this function to exclude cancelled events

CREATE OR REPLACE FUNCTION get_user_calendar_events(
  user_uuid UUID,
  start_date_param DATE,
  end_date_param DATE
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  event_type VARCHAR(50),
  start_date DATE,
  start_time TIME,
  end_date DATE,
  end_time TIME,
  location TEXT,
  status VARCHAR(20),
  is_organizer BOOLEAN,
  is_attendee BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    e.id,
    e.title,
    e.description,
    e.event_type,
    e.start_date,
    e.start_time,
    e.end_date,
    e.end_time,
    e.location,
    e.status,
    (e.organizer_id = user_uuid) as is_organizer,
    (e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text))) as is_attendee
  FROM calendar_events e
  WHERE
    e.start_date <= end_date_param
    AND e.end_date >= start_date_param
    -- IMPORTANT: Exclude cancelled events
    AND e.status != 'cancelled'
    AND (
      e.organizer_id = user_uuid
      OR e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text))
      OR e.visibility = 'public'
    )
  ORDER BY e.start_date, e.start_time;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3. VERIFICATION
-- ================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ Calendar Events Cancelled Filter Migration Completed';
  RAISE NOTICE '';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ get_accessible_calendar_events now excludes cancelled events';
  RAISE NOTICE '  ✓ get_user_calendar_events now excludes cancelled events';
  RAISE NOTICE '';
  RAISE NOTICE 'This fixes the issue where deleted events (status=cancelled) still appear after reload';
END $$;
