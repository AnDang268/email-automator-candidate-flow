/**
 * Fix calendar event trigger for interview schedules
 *
 * Problem:
 * The trigger `auto_create_calendar_event_for_interview()` references
 * NEW.candidate_name and NEW.position which don't exist in interview_schedules table.
 * This causes error: "record 'new' has no field 'candidate_name'" (42703)
 *
 * Solution:
 * Join with candidates table to get candidate name and position_applied
 */

-- Drop and recreate the trigger function with proper column references
CREATE OR REPLACE FUNCTION auto_create_calendar_event_for_interview()
RETURNS TRIGGER AS $$
DECLARE
  candidate_record RECORD;
  event_title TEXT;
  event_description TEXT;
BEGIN
  -- Get candidate info from candidates table
  SELECT
    full_name,
    position_applied
  INTO candidate_record
  FROM candidates
  WHERE id = NEW.candidate_id;

  -- Build event title and description
  IF candidate_record IS NOT NULL THEN
    event_title := 'Phỏng vấn: ' || COALESCE(candidate_record.full_name, 'Ứng viên') || ' - ' || COALESCE(candidate_record.position_applied, NEW.interview_round);
    event_description := 'Phỏng vấn vòng ' || NEW.interview_round || ' cho vị trí ' || COALESCE(candidate_record.position_applied, 'N/A');
  ELSE
    event_title := 'Phỏng vấn: Ứng viên - ' || NEW.interview_round;
    event_description := 'Phỏng vấn vòng ' || NEW.interview_round;
  END IF;

  -- Create calendar event for interview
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
    created_by
  ) VALUES (
    event_title,
    event_description,
    'interview',
    NEW.scheduled_date,
    NEW.scheduled_time,
    NEW.scheduled_date,
    (NEW.scheduled_time::time + (NEW.duration_minutes || ' minutes')::interval)::time,
    NEW.location,
    NEW.location_type,
    NEW.meeting_link,
    NEW.created_by,
    'HR Department',
    'nhansu@kienthanhtin.com',
    jsonb_build_array(
      jsonb_build_object(
        'user_id', NEW.interviewer_id::text,
        'name', NEW.interviewer_name,
        'email', NEW.interviewer_email,
        'status', 'pending'
      )
    ),
    NEW.id,
    NEW.candidate_id,
    NEW.application_id,
    '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb,
    NEW.created_by
  );

  RAISE NOTICE 'Created calendar event for interview schedule %', NEW.id;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the entire INSERT
    RAISE WARNING 'Failed to create calendar event for interview %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Log the change
DO $$
BEGIN
  RAISE NOTICE '✅ Fixed auto_create_calendar_event_for_interview() trigger';
  RAISE NOTICE '📝 Now queries candidates table for name and position';
END $$;
