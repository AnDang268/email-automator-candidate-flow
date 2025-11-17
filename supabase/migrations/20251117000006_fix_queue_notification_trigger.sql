/**
 * Fix queue_interview_notification trigger function
 *
 * Problem:
 * The trigger function references NEW.candidate_name, NEW.position, etc.
 * which don't exist in interview_schedules table.
 * This causes error: "record 'new' has no field 'candidate_name'" (42703)
 *
 * Solution:
 * Query candidates table to get candidate info, similar to calendar trigger fix.
 */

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

-- Log the change
DO $$
BEGIN
  RAISE NOTICE '✅ Fixed queue_interview_notification() trigger';
  RAISE NOTICE '📝 Now queries candidates table for name/email/position';
END $$;
