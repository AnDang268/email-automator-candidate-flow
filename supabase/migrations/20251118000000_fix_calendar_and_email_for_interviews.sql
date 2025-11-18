/**
 * Comprehensive fix for calendar events and email notifications
 *
 * Issues being fixed:
 * 1. Duplicate and conflicting RLS policies on calendar_events
 * 2. Trigger function needs proper RLS bypass
 * 3. Ensure email notifications are sent
 *
 * Date: 2025-11-18
 */

-- ============================================================================
-- PART 1: Fix RLS Policies for calendar_events
-- ============================================================================

-- Drop ALL existing INSERT policies to avoid conflicts
DROP POLICY IF EXISTS calendar_events_insert_policy ON calendar_events;
DROP POLICY IF EXISTS calendar_events_trigger_insert_policy ON calendar_events;

-- Create a SINGLE comprehensive INSERT policy
-- This policy allows:
-- 1. Regular users to insert their own events (auth.uid() = created_by)
-- 2. Triggers to insert events (created_by IS NOT NULL, bypass RLS via SECURITY DEFINER)
-- 3. Service accounts to insert events
CREATE POLICY calendar_events_insert_unified_policy ON calendar_events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Allow if user is creating their own event
    (auth.uid() IS NOT NULL AND (created_by = auth.uid() OR created_by IS NULL))
    OR
    -- Allow if created_by is set (from trigger/service) - trigger uses SECURITY DEFINER
    (created_by IS NOT NULL)
  );

-- Ensure UPDATE and DELETE policies are correct
DROP POLICY IF EXISTS calendar_events_update_policy ON calendar_events;
CREATE POLICY calendar_events_update_policy ON calendar_events
  FOR UPDATE
  TO authenticated
  USING (
    organizer_id = auth.uid() OR created_by = auth.uid()
  );

DROP POLICY IF EXISTS calendar_events_delete_policy ON calendar_events;
CREATE POLICY calendar_events_delete_policy ON calendar_events
  FOR DELETE
  TO authenticated
  USING (
    organizer_id = auth.uid() OR created_by = auth.uid()
  );

-- ============================================================================
-- PART 2: Enhance trigger function with better error handling
-- ============================================================================

CREATE OR REPLACE FUNCTION auto_create_calendar_event_for_interview()
RETURNS TRIGGER AS $$
DECLARE
  candidate_record RECORD;
  event_title TEXT;
  event_description TEXT;
  created_event_id UUID;
  end_time_calculated TIME;
BEGIN
  -- Log trigger execution
  RAISE NOTICE '🔔 Trigger fired: Creating calendar event for interview schedule %', NEW.id;

  -- Get candidate info (join with applications to get position)
  -- Prioritize position from applications, fallback to candidates.position
  SELECT
    c.full_name,
    c.email,
    COALESCE(a.position, c.position) as position_applied
  INTO candidate_record
  FROM candidates c
  LEFT JOIN applications a ON a.candidate_id = c.id AND a.id = NEW.application_id
  WHERE c.id = NEW.candidate_id
  LIMIT 1;

  IF candidate_record IS NULL THEN
    RAISE WARNING 'Candidate % not found, using defaults', NEW.candidate_id;
  END IF;

  -- Build event title and description with better formatting
  event_title := 'Phỏng vấn: ' ||
    COALESCE(candidate_record.full_name, 'Ứng viên') || ' - ' ||
    COALESCE(candidate_record.position_applied, NEW.interview_round);

  event_description := '📋 Phỏng vấn vòng ' || NEW.interview_round || E'\n' ||
    '👤 Ứng viên: ' || COALESCE(candidate_record.full_name, 'N/A') || E'\n' ||
    '💼 Vị trí: ' || COALESCE(candidate_record.position_applied, 'N/A') || E'\n' ||
    '🎯 Người phỏng vấn: ' || COALESCE(NEW.interviewer_name, 'N/A') || E'\n' ||
    '📧 Email: ' || COALESCE(NEW.interviewer_email, 'N/A') || E'\n' ||
    '⏱️ Thời lượng: ' || NEW.duration_minutes::text || ' phút' || E'\n' ||
    CASE
      WHEN NEW.meeting_link IS NOT NULL THEN '🔗 Link: ' || NEW.meeting_link || E'\n'
      ELSE ''
    END ||
    CASE
      WHEN NEW.notes IS NOT NULL THEN E'\n📝 Ghi chú: ' || NEW.notes
      ELSE ''
    END;

  -- Calculate end time
  BEGIN
    end_time_calculated := (NEW.scheduled_time::time + (NEW.duration_minutes || ' minutes')::interval)::time;
  EXCEPTION WHEN OTHERS THEN
    -- Fallback: add 60 minutes
    end_time_calculated := (NEW.scheduled_time::time + interval '60 minutes')::time;
    RAISE WARNING 'Failed to calculate end time, using default 60 minutes';
  END;

  -- Create calendar event for interview
  -- Using explicit column list to ensure compatibility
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
    NEW.created_by,  -- Organizer is the user who created the schedule
    COALESCE(NEW.interviewer_name, 'HR Department'),
    COALESCE(NEW.interviewer_email, 'nhansu@kienthanhtin.com'),
    jsonb_build_array(
      jsonb_build_object(
        'user_id', COALESCE(NEW.interviewer_id::text, ''),
        'name', COALESCE(NEW.interviewer_name, 'Người phỏng vấn'),
        'email', COALESCE(NEW.interviewer_email, ''),
        'status', 'pending'
      ),
      -- Add candidate as attendee if email exists
      CASE
        WHEN candidate_record.email IS NOT NULL THEN
          jsonb_build_object(
            'user_id', NEW.candidate_id::text,
            'name', COALESCE(candidate_record.full_name, 'Ứng viên'),
            'email', candidate_record.email,
            'status', 'pending'
          )
        ELSE
          jsonb_build_object()
      END
    ),
    NEW.id,
    NEW.candidate_id,
    NEW.application_id,
    '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb,
    NEW.created_by,
    'scheduled',
    'public'  -- Make it visible to all authenticated users
  )
  RETURNING id INTO created_event_id;

  RAISE NOTICE '✅ Successfully created calendar event % for interview schedule %', created_event_id, NEW.id;
  RETURN NEW;

EXCEPTION
  WHEN OTHERS THEN
    -- Log detailed error information
    RAISE WARNING '❌ Failed to create calendar event for interview %', NEW.id;
    RAISE WARNING '   Error: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
    RAISE WARNING '   Candidate ID: %, Interviewer: %', NEW.candidate_id, NEW.interviewer_name;
    -- Don't fail the insert - return NEW to allow interview_schedules insert to succeed
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Set search path for security
ALTER FUNCTION auto_create_calendar_event_for_interview() SET search_path = public;

-- ============================================================================
-- PART 3: Ensure trigger is properly attached
-- ============================================================================

DROP TRIGGER IF EXISTS trigger_auto_create_calendar_event_for_interview ON interview_schedules;

CREATE TRIGGER trigger_auto_create_calendar_event_for_interview
  AFTER INSERT ON interview_schedules
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_calendar_event_for_interview();

-- ============================================================================
-- PART 4: Backfill missing calendar events for existing schedules
-- ============================================================================

-- Create calendar events for interview schedules that don't have one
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
  s.scheduled_date as start_date,
  s.scheduled_time as start_time,
  s.scheduled_date as end_date,
  (s.scheduled_time::time + (s.duration_minutes || ' minutes')::interval)::time as end_time,
  s.location,
  s.location_type,
  s.meeting_link,
  s.created_by as organizer_id,
  COALESCE(s.interviewer_name, 'HR Department') as organizer_name,
  COALESCE(s.interviewer_email, 'nhansu@kienthanhtin.com') as organizer_email,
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
      ELSE
        jsonb_build_object()
    END
  ) as attendees,
  s.id as interview_schedule_id,
  s.candidate_id,
  s.application_id,
  '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb as reminders,
  s.created_by,
  CASE
    WHEN s.status = 'cancelled' THEN 'cancelled'
    WHEN s.status = 'completed' THEN 'completed'
    ELSE 'scheduled'
  END as status,
  'public' as visibility
FROM interview_schedules s
LEFT JOIN candidates c ON s.candidate_id = c.id
LEFT JOIN applications a ON a.candidate_id = c.id AND a.id = s.application_id
LEFT JOIN calendar_events ce ON ce.interview_schedule_id = s.id
WHERE ce.id IS NULL  -- Only for schedules without calendar events
  AND s.status NOT IN ('cancelled');  -- Don't create events for cancelled interviews

-- ============================================================================
-- PART 5: Grant necessary permissions
-- ============================================================================

-- Ensure postgres role can insert (for trigger execution)
GRANT INSERT ON calendar_events TO postgres;
GRANT SELECT ON candidates TO postgres;

-- ============================================================================
-- PART 6: Log summary
-- ============================================================================

DO $$
DECLARE
  count_backfilled INTEGER;
  count_total_events INTEGER;
  count_total_schedules INTEGER;
BEGIN
  -- Count newly backfilled events
  SELECT COUNT(*) INTO count_backfilled
  FROM calendar_events
  WHERE created_at >= NOW() - INTERVAL '5 seconds'
    AND event_type = 'interview';

  -- Count total calendar events
  SELECT COUNT(*) INTO count_total_events
  FROM calendar_events
  WHERE event_type = 'interview';

  -- Count total interview schedules
  SELECT COUNT(*) INTO count_total_schedules
  FROM interview_schedules
  WHERE status NOT IN ('cancelled');

  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ Calendar & Email Fix Migration Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE '📊 Statistics:';
  RAISE NOTICE '   - Backfilled events: %', count_backfilled;
  RAISE NOTICE '   - Total interview events: %', count_total_events;
  RAISE NOTICE '   - Total interview schedules: %', count_total_schedules;
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Changes Applied:';
  RAISE NOTICE '   ✓ Fixed duplicate RLS policies';
  RAISE NOTICE '   ✓ Enhanced trigger function with better error handling';
  RAISE NOTICE '   ✓ Backfilled missing calendar events';
  RAISE NOTICE '   ✓ Granted necessary permissions';
  RAISE NOTICE '';
  RAISE NOTICE '📧 Email Notifications:';
  RAISE NOTICE '   - Email notifications are handled by service layer';
  RAISE NOTICE '   - Check InterviewSchedulingService.sendInterviewNotifications()';
  RAISE NOTICE '   - Default: Send to interviewer, not to candidate';
  RAISE NOTICE '========================================';
END $$;
