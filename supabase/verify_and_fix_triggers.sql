-- =====================================================================
-- VERIFY AND FIX INTERVIEW TRIGGERS
-- =====================================================================
-- Run this script in Supabase SQL Editor to check if triggers are working
-- and apply fixes if needed.
--
-- Date: 2025-11-17
-- =====================================================================

-- STEP 1: Check if triggers exist
-- =====================================================================
SELECT
  trigger_name,
  event_manipulation,
  action_timing
FROM information_schema.triggers
WHERE event_object_table = 'interview_schedules'
ORDER BY trigger_name;

-- Expected output:
-- trigger_auto_create_calendar_event_for_interview | INSERT | AFTER
-- trigger_queue_interview_notification             | INSERT | AFTER
-- set_interview_schedules_updated_at               | UPDATE | BEFORE

-- =====================================================================
-- STEP 2: Check the most recent interview schedule
-- =====================================================================
SELECT
  id,
  candidate_id,
  interview_round,
  interviewer_name,
  created_at
FROM interview_schedules
ORDER BY created_at DESC
LIMIT 1;

-- =====================================================================
-- STEP 3: Check if calendar event was created for that interview
-- =====================================================================
SELECT
  id,
  title,
  interview_schedule_id,
  created_at
FROM calendar_events
WHERE interview_schedule_id IS NOT NULL
ORDER BY created_at DESC
LIMIT 5;

-- =====================================================================
-- STEP 4: Check if notification was queued for that interview
-- =====================================================================
SELECT
  id,
  recipient_email,
  notification_type,
  related_entity_id,
  status,
  created_at
FROM notification_queue
ORDER BY created_at DESC
LIMIT 5;

-- =====================================================================
-- STEP 5: Fix the trigger functions (run these CREATE OR REPLACE)
-- =====================================================================

-- Fix 1: Calendar trigger function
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

-- Fix 2: Notification queue trigger function
CREATE OR REPLACE FUNCTION queue_interview_notification()
RETURNS TRIGGER AS $$
DECLARE
  candidate_record RECORD;
BEGIN
  -- Get candidate info from candidates table
  SELECT
    full_name,
    email,
    phone,
    position_applied
  INTO candidate_record
  FROM candidates
  WHERE id = NEW.candidate_id;

  -- Queue notification email in notification_queue table
  INSERT INTO notification_queue (
    recipient_email,
    recipient_name,
    notification_type,
    template_code,
    template_variables,
    scheduled_send_time,
    priority,
    related_entity_type,
    related_entity_id,
    status,
    created_at
  ) VALUES (
    NEW.interviewer_email,
    NEW.interviewer_name,
    'INTERVIEW_ASSIGNMENT',
    'TEMPLATE_INTERVIEWER_ASSIGNMENT',
    jsonb_build_object(
      'interviewScheduleId', NEW.id,
      'candidateId', NEW.candidate_id,
      'candidateName', COALESCE(candidate_record.full_name, 'Ứng viên'),
      'candidateEmail', COALESCE(candidate_record.email, ''),
      'candidatePhone', COALESCE(candidate_record.phone, ''),
      'position', COALESCE(candidate_record.position_applied, 'N/A'),
      'interviewRound', NEW.interview_round,
      'interviewDate', NEW.scheduled_date,
      'interviewTime', NEW.scheduled_time,
      'interviewLocation', NEW.location,
      'duration', NEW.duration_minutes,
      'interviewerName', NEW.interviewer_name,
      'interviewerEmail', NEW.interviewer_email
    ),
    NOW(), -- Send immediately
    1, -- HIGH priority (integer, not string)
    'interview_schedule',
    NEW.id,
    'PENDING',
    NOW()
  );

  RAISE NOTICE 'Queued interview assignment notification for %', NEW.interviewer_email;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the INSERT
    RAISE WARNING 'Failed to queue notification: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================================
-- STEP 6: Verify the triggers are properly attached
-- =====================================================================
SELECT
  tgname as trigger_name,
  tgenabled as enabled,
  pg_get_triggerdef(oid) as definition
FROM pg_trigger
WHERE tgrelid = 'interview_schedules'::regclass
AND tgname LIKE '%interview%' OR tgname LIKE '%calendar%' OR tgname LIKE '%notification%';

-- =====================================================================
-- STEP 7: Test by inserting a test interview (OPTIONAL - BE CAREFUL)
-- =====================================================================
-- Uncomment to test:
/*
INSERT INTO interview_schedules (
  candidate_id,
  interview_round,
  scheduled_date,
  scheduled_time,
  duration_minutes,
  location_type,
  location,
  interviewer_name,
  interviewer_email,
  status
) VALUES (
  'YOUR_CANDIDATE_ID_HERE',
  'test_round',
  CURRENT_DATE + 1,
  '10:00'::time,
  60,
  'office',
  'Test Location',
  'Test Interviewer',
  'test@example.com',
  'scheduled'
);
*/

-- After running Step 5 (the CREATE OR REPLACE functions),
-- the next interview schedule INSERT should automatically create
-- calendar events and queue notifications.
