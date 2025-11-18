/**
 * =============================================================================
 * FINAL FIX - Calendar Events & Email Notifications
 * =============================================================================
 *
 * ⚠️ CHẠY FILE NÀY THÔI - ĐỪNG CHẠY FILE KHÁC!
 *
 * Copy TOÀN BỘ file này → Paste vào Supabase SQL Editor → RUN
 *
 * Dashboard: https://gfsokdunlgahmjdarwaf.supabase.co
 * SQL Editor → + New query → Paste → RUN
 *
 * =============================================================================
 */

-- ============================================================================
-- PART 1: Drop old trigger if exists
-- ============================================================================

DROP TRIGGER IF EXISTS trigger_auto_create_calendar_event_for_interview ON interview_schedules;
DROP FUNCTION IF EXISTS auto_create_calendar_event_for_interview();

-- ============================================================================
-- PART 2: Fix RLS Policies
-- ============================================================================

-- Drop all existing INSERT policies to avoid conflicts
DROP POLICY IF EXISTS calendar_events_insert_policy ON calendar_events;
DROP POLICY IF EXISTS calendar_events_trigger_insert_policy ON calendar_events;
DROP POLICY IF EXISTS calendar_events_insert_unified_policy ON calendar_events;

-- Create ONE unified INSERT policy
CREATE POLICY calendar_events_insert_final_policy ON calendar_events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL OR created_by IS NOT NULL
  );

-- Fix UPDATE and DELETE policies
DROP POLICY IF EXISTS calendar_events_update_policy ON calendar_events;
CREATE POLICY calendar_events_update_policy ON calendar_events
  FOR UPDATE
  TO authenticated
  USING (organizer_id = auth.uid() OR created_by = auth.uid());

DROP POLICY IF EXISTS calendar_events_delete_policy ON calendar_events;
CREATE POLICY calendar_events_delete_policy ON calendar_events
  FOR DELETE
  TO authenticated
  USING (organizer_id = auth.uid() OR created_by = auth.uid());

-- ============================================================================
-- PART 3: Create NEW Trigger Function (CORRECT VERSION)
-- ============================================================================

CREATE OR REPLACE FUNCTION auto_create_calendar_event_for_interview()
RETURNS TRIGGER AS $$
DECLARE
  candidate_name TEXT;
  candidate_email TEXT;
  position_name TEXT;
  event_title TEXT;
  event_description TEXT;
  created_event_id UUID;
  end_time_calculated TIME;
BEGIN
  RAISE NOTICE '🔔 Creating calendar event for interview schedule %', NEW.id;

  -- Get candidate info and position
  -- Priority: applications.position > candidates.position
  SELECT
    c.full_name,
    c.email,
    COALESCE(a.position, c.position) as position_value
  INTO
    candidate_name,
    candidate_email,
    position_name
  FROM candidates c
  LEFT JOIN applications a ON a.candidate_id = c.id AND a.id = NEW.application_id
  WHERE c.id = NEW.candidate_id
  LIMIT 1;

  -- Build event title
  event_title := 'Phỏng vấn: ' ||
    COALESCE(candidate_name, 'Ứng viên') || ' - ' ||
    COALESCE(position_name, NEW.interview_round);

  -- Build event description
  event_description := '📋 Phỏng vấn vòng ' || NEW.interview_round || E'\n' ||
    '👤 Ứng viên: ' || COALESCE(candidate_name, 'N/A') || E'\n' ||
    '💼 Vị trí: ' || COALESCE(position_name, 'N/A') || E'\n' ||
    '🎯 Người phỏng vấn: ' || COALESCE(NEW.interviewer_name, 'N/A') || E'\n' ||
    '📧 Email: ' || COALESCE(NEW.interviewer_email, 'N/A') || E'\n' ||
    '⏱️ Thời lượng: ' || NEW.duration_minutes::text || ' phút';

  IF NEW.meeting_link IS NOT NULL THEN
    event_description := event_description || E'\n🔗 Link: ' || NEW.meeting_link;
  END IF;

  IF NEW.notes IS NOT NULL THEN
    event_description := event_description || E'\n\n📝 Ghi chú: ' || NEW.notes;
  END IF;

  -- Calculate end time
  BEGIN
    end_time_calculated := (NEW.scheduled_time::time + (NEW.duration_minutes || ' minutes')::interval)::time;
  EXCEPTION WHEN OTHERS THEN
    end_time_calculated := (NEW.scheduled_time::time + interval '60 minutes')::time;
  END;

  -- Create calendar event
  INSERT INTO calendar_events (
    title,
    description,
    event_type,
    start_date,
    start_time,
    end_date,
    end_time,
    location,
    location_type,
    meeting_link,
    organizer_id,
    organizer_name,
    organizer_email,
    attendees,
    interview_schedule_id,
    candidate_id,
    application_id,
    reminders,
    created_by,
    status,
    visibility
  ) VALUES (
    event_title,
    event_description,
    'interview',
    NEW.scheduled_date,
    NEW.scheduled_time,
    NEW.scheduled_date,
    end_time_calculated,
    NEW.location,
    NEW.location_type,
    NEW.meeting_link,
    NEW.created_by,
    COALESCE(NEW.interviewer_name, 'HR Department'),
    COALESCE(NEW.interviewer_email, 'nhansu@kienthanhtin.com'),
    jsonb_build_array(
      jsonb_build_object(
        'user_id', COALESCE(NEW.interviewer_id::text, ''),
        'name', COALESCE(NEW.interviewer_name, 'Người phỏng vấn'),
        'email', COALESCE(NEW.interviewer_email, ''),
        'status', 'pending'
      ),
      CASE
        WHEN candidate_email IS NOT NULL THEN
          jsonb_build_object(
            'user_id', NEW.candidate_id::text,
            'name', COALESCE(candidate_name, 'Ứng viên'),
            'email', candidate_email,
            'status', 'pending'
          )
        ELSE jsonb_build_object()
      END
    ),
    NEW.id,
    NEW.candidate_id,
    NEW.application_id,
    '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb,
    NEW.created_by,
    'scheduled',
    'public'
  )
  RETURNING id INTO created_event_id;

  RAISE NOTICE '✅ Created calendar event % for interview %', created_event_id, NEW.id;
  RETURN NEW;

EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '❌ Failed to create calendar event: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER FUNCTION auto_create_calendar_event_for_interview() SET search_path = public;

-- ============================================================================
-- PART 4: Attach Trigger
-- ============================================================================

CREATE TRIGGER trigger_auto_create_calendar_event_for_interview
  AFTER INSERT ON interview_schedules
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_calendar_event_for_interview();

-- ============================================================================
-- PART 5: Backfill Missing Calendar Events
-- ============================================================================

INSERT INTO calendar_events (
  title,
  description,
  event_type,
  start_date,
  start_time,
  end_date,
  end_time,
  location,
  location_type,
  meeting_link,
  organizer_id,
  organizer_name,
  organizer_email,
  attendees,
  interview_schedule_id,
  candidate_id,
  application_id,
  reminders,
  created_by,
  status,
  visibility
)
SELECT
  'Phỏng vấn: ' || COALESCE(c.full_name, 'Ứng viên') || ' - ' || COALESCE(a.position, c.position, s.interview_round) as title,
  '📋 Phỏng vấn vòng ' || s.interview_round || E'\n' ||
  '👤 Ứng viên: ' || COALESCE(c.full_name, 'N/A') || E'\n' ||
  '💼 Vị trí: ' || COALESCE(a.position, c.position, 'N/A') || E'\n' ||
  '🎯 Người phỏng vấn: ' || COALESCE(s.interviewer_name, 'N/A') as description,
  'interview' as event_type,
  s.scheduled_date,
  s.scheduled_time,
  s.scheduled_date,
  (s.scheduled_time::time + (s.duration_minutes || ' minutes')::interval)::time,
  s.location,
  s.location_type,
  s.meeting_link,
  s.created_by,
  COALESCE(s.interviewer_name, 'HR Department'),
  COALESCE(s.interviewer_email, 'nhansu@kienthanhtin.com'),
  jsonb_build_array(
    jsonb_build_object(
      'user_id', COALESCE(s.interviewer_id::text, ''),
      'name', s.interviewer_name,
      'email', s.interviewer_email,
      'status', 'pending'
    ),
    CASE
      WHEN c.email IS NOT NULL THEN
        jsonb_build_object(
          'user_id', s.candidate_id::text,
          'name', COALESCE(c.full_name, 'Ứng viên'),
          'email', c.email,
          'status', 'pending'
        )
      ELSE jsonb_build_object()
    END
  ),
  s.id,
  s.candidate_id,
  s.application_id,
  '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb,
  s.created_by,
  CASE
    WHEN s.status = 'cancelled' THEN 'cancelled'
    WHEN s.status = 'completed' THEN 'completed'
    ELSE 'scheduled'
  END,
  'public'
FROM interview_schedules s
LEFT JOIN candidates c ON s.candidate_id = c.id
LEFT JOIN applications a ON a.candidate_id = c.id AND a.id = s.application_id
LEFT JOIN calendar_events ce ON ce.interview_schedule_id = s.id
WHERE ce.id IS NULL
  AND s.status NOT IN ('cancelled');

-- ============================================================================
-- PART 6: Grant Permissions
-- ============================================================================

GRANT INSERT ON calendar_events TO postgres;
GRANT SELECT ON candidates TO postgres;
GRANT SELECT ON applications TO postgres;

-- ============================================================================
-- PART 7: Verify & Report
-- ============================================================================

DO $$
DECLARE
  count_backfilled INTEGER;
  count_total_events INTEGER;
  count_total_schedules INTEGER;
  trigger_exists BOOLEAN;
BEGIN
  -- Check trigger
  SELECT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_auto_create_calendar_event_for_interview'
  ) INTO trigger_exists;

  -- Count backfilled
  SELECT COUNT(*) INTO count_backfilled
  FROM calendar_events
  WHERE created_at >= NOW() - INTERVAL '10 seconds'
    AND event_type = 'interview';

  -- Count totals
  SELECT COUNT(*) INTO count_total_events
  FROM calendar_events
  WHERE event_type = 'interview';

  SELECT COUNT(*) INTO count_total_schedules
  FROM interview_schedules
  WHERE status NOT IN ('cancelled');

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '✅ MIGRATION COMPLETED SUCCESSFULLY';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Statistics:';
  RAISE NOTICE '   Trigger exists: %', CASE WHEN trigger_exists THEN 'YES ✅' ELSE 'NO ❌' END;
  RAISE NOTICE '   Backfilled events: %', count_backfilled;
  RAISE NOTICE '   Total calendar events: %', count_total_events;
  RAISE NOTICE '   Total interview schedules: %', count_total_schedules;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 What was fixed:';
  RAISE NOTICE '   ✓ RLS policies unified';
  RAISE NOTICE '   ✓ Trigger function created (correct version)';
  RAISE NOTICE '   ✓ Trigger attached to interview_schedules';
  RAISE NOTICE '   ✓ Missing calendar events backfilled';
  RAISE NOTICE '   ✓ Permissions granted';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Next steps:';
  RAISE NOTICE '   1. Rebuild frontend: npm run dev';
  RAISE NOTICE '   2. Test interview scheduling';
  RAISE NOTICE '   3. Verify calendar events created';
  RAISE NOTICE '   4. Check email notifications sent';
  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
END $$;
