-- ================================================================
-- MIGRATION: Add Interview Notification & Reminder System
-- ================================================================
-- Purpose: Auto-send email notifications for interview scheduling
-- Features:
--   1. Auto-send assignment email when interview is created
--   2. Reminder system (24h before interview)
--   3. Mark interview as completed workflow
-- Date: 2025-11-14
--
-- DEPENDENCY: Requires migration 20251110000000_create_interview_schedules.sql
-- ================================================================

-- 1. ADD NOTIFICATION TRACKING FIELDS (if not exists)
-- ====================================================

-- Check if interview_schedules table exists before altering
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename = 'interview_schedules'
  ) THEN
    RAISE EXCEPTION 'Table interview_schedules does not exist. Please run migration 20251110000000_create_interview_schedules.sql first.';
  END IF;
END $$;

ALTER TABLE interview_schedules
ADD COLUMN IF NOT EXISTS notification_sent_at TIMESTAMPTZ;

COMMENT ON COLUMN interview_schedules.notification_sent_at IS
  'Timestamp when assignment email was sent to interviewer';

-- Already have reminder_sent_at from previous migration
-- Already have completed_at from previous migration


-- 2. CREATE FUNCTION TO QUEUE INTERVIEW NOTIFICATION
-- ====================================================

CREATE OR REPLACE FUNCTION queue_interview_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- Queue notification email in notification_queue table
  -- This will be picked up by a worker or API endpoint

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
      'candidateName', NEW.candidate_name,
      'position', NEW.position,
      'interviewRound', NEW.interview_round,
      'interviewDate', NEW.interview_date,
      'interviewTime', NEW.interview_time,
      'interviewLocation', NEW.interview_location,
      'duration', NEW.duration_minutes
    ),
    NOW(), -- Send immediately
    'HIGH',
    'interview_schedule',
    NEW.id,
    'PENDING',
    NOW()
  );

  RAISE NOTICE 'Queued interview assignment notification for %', NEW.interviewer_email;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION queue_interview_notification IS
  'Queue assignment email when interview schedule is created';


-- 3. CREATE TRIGGER FOR AUTO-NOTIFICATION
-- =========================================

DROP TRIGGER IF EXISTS trigger_queue_interview_notification
  ON interview_schedules;

CREATE TRIGGER trigger_queue_interview_notification
  AFTER INSERT ON interview_schedules
  FOR EACH ROW
  EXECUTE FUNCTION queue_interview_notification();

COMMENT ON TRIGGER trigger_queue_interview_notification
  ON interview_schedules IS
  'Auto-queue notification when interview is scheduled';


-- 4. CREATE FUNCTION TO GET PENDING REMINDERS
-- =============================================

CREATE OR REPLACE FUNCTION get_pending_interview_reminders()
RETURNS TABLE (
  id UUID,
  candidate_id UUID,
  candidate_name TEXT,
  candidate_email TEXT,
  candidate_phone TEXT,
  job_position TEXT,
  interview_round TEXT,
  interview_stage VARCHAR(50),
  interviewer_id UUID,
  interviewer_name TEXT,
  interviewer_email TEXT,
  interview_date TIMESTAMPTZ,
  interview_time TIME,
  interview_location TEXT,
  meeting_link TEXT,
  duration_minutes INTEGER,
  notes TEXT
) AS $$
BEGIN
  -- Return interviews happening in next 24-48 hours that haven't sent reminder
  RETURN QUERY
  SELECT
    s.id,
    s.candidate_id,
    c.full_name::TEXT,
    c.email::TEXT,
    c.phone::TEXT,
    a.position::TEXT,
    s.interview_round::TEXT,
    COALESCE(a.current_stage, s.interview_round)::VARCHAR(50),
    s.interviewer_id,
    s.interviewer_name::TEXT,
    s.interviewer_email::TEXT,
    (s.scheduled_date + s.scheduled_time::TIME)::TIMESTAMPTZ,
    s.scheduled_time,
    s.location::TEXT,
    s.meeting_link::TEXT,
    s.duration_minutes,
    s.notes::TEXT
  FROM interview_schedules s
  INNER JOIN candidates c ON c.id = s.candidate_id
  LEFT JOIN applications a ON a.id = s.application_id
  WHERE
    -- Interview is in the next 24-48 hours
    s.scheduled_date + s.scheduled_time::TIME >= NOW() + INTERVAL '23 hours'
    AND s.scheduled_date + s.scheduled_time::TIME <= NOW() + INTERVAL '25 hours'
    -- Reminder not sent yet
    AND s.reminder_sent_at IS NULL
    -- Interview not completed
    AND s.completed_at IS NULL
  ORDER BY s.scheduled_date ASC, s.scheduled_time ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_pending_interview_reminders IS
  'Get interviews that need reminder email (24h before)';


-- 5. CREATE FUNCTION TO QUEUE REMINDERS
-- =======================================

CREATE OR REPLACE FUNCTION queue_interview_reminders()
RETURNS INTEGER AS $$
DECLARE
  reminder_count INTEGER := 0;
  reminder_record RECORD;
BEGIN
  -- Loop through pending reminders
  FOR reminder_record IN
    SELECT * FROM get_pending_interview_reminders()
  LOOP
    -- Queue reminder email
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
      reminder_record.interviewer_email,
      reminder_record.interviewer_name,
      'INTERVIEW_REMINDER',
      'TEMPLATE_INTERVIEWER_REMINDER',
      jsonb_build_object(
        'interviewScheduleId', reminder_record.id,
        'candidateId', reminder_record.candidate_id,
        'candidateName', reminder_record.candidate_name,
        'position', reminder_record.position,
        'interviewRound', reminder_record.interview_round,
        'interviewDate', reminder_record.interview_date,
        'interviewTime', reminder_record.interview_time,
        'interviewLocation', reminder_record.interview_location,
        'duration', reminder_record.duration_minutes
      ),
      NOW(), -- Send immediately
      'NORMAL',
      'interview_schedule',
      reminder_record.id,
      'PENDING',
      NOW()
    );

    -- Mark reminder as queued
    UPDATE interview_schedules
    SET reminder_sent_at = NOW()
    WHERE id = reminder_record.id;

    reminder_count := reminder_count + 1;
  END LOOP;

  RAISE NOTICE 'Queued % interview reminder(s)', reminder_count;
  RETURN reminder_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION queue_interview_reminders IS
  'Queue reminder emails for all pending interviews (call this via cron)';


-- 6. CREATE FUNCTION TO MARK INTERVIEW COMPLETED
-- ================================================

CREATE OR REPLACE FUNCTION mark_interview_completed(
  schedule_id UUID,
  evaluation_id UUID DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  schedule_record RECORD;
BEGIN
  -- Get interview schedule
  SELECT * INTO schedule_record
  FROM interview_schedules
  WHERE id = schedule_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Interview schedule not found: %', schedule_id;
  END IF;

  -- Mark as completed
  UPDATE interview_schedules
  SET
    completed_at = NOW(),
    evaluation_id = COALESCE(mark_interview_completed.evaluation_id, interview_schedules.evaluation_id)
  WHERE id = schedule_id;

  -- If evaluation provided, notify HR
  IF evaluation_id IS NOT NULL THEN
    -- Queue HR notification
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
      'nhansu@kienthanhtin.com', -- HR email (will be sent to all HR in service layer)
      'Phòng Nhân sự',
      'EVALUATION_COMPLETED',
      'TEMPLATE_EVALUATION_COMPLETED_NOTIFY',
      jsonb_build_object(
        'evaluationId', evaluation_id,
        'candidateId', schedule_record.candidate_id,
        'candidateName', schedule_record.candidate_name
      ),
      NOW(),
      'NORMAL',
      'candidate_evaluation',
      evaluation_id,
      'PENDING',
      NOW()
    );
  END IF;

  RAISE NOTICE 'Marked interview % as completed', schedule_id;
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION mark_interview_completed IS
  'Mark interview as completed and optionally link to evaluation';


-- 7. CREATE FUNCTION TO AUTO-COMPLETE WHEN EVALUATION CREATED
-- =============================================================

CREATE OR REPLACE FUNCTION auto_complete_interview_from_evaluation()
RETURNS TRIGGER AS $$
DECLARE
  schedule_id_value UUID;
BEGIN
  -- Find interview schedule for this candidate/stage
  SELECT id INTO schedule_id_value
  FROM interview_schedules
  WHERE candidate_id = NEW.candidate_id
    AND interview_stage = NEW.evaluation_stage
    AND completed_at IS NULL
  ORDER BY interview_date DESC
  LIMIT 1;

  -- If found, mark as completed
  IF schedule_id_value IS NOT NULL THEN
    PERFORM mark_interview_completed(schedule_id_value, NEW.id);
    RAISE NOTICE 'Auto-completed interview schedule % for evaluation %',
      schedule_id_value, NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION auto_complete_interview_from_evaluation IS
  'Auto-mark interview completed when evaluation is created for same stage';


-- 8. CREATE TRIGGER FOR AUTO-COMPLETE
-- =====================================

DROP TRIGGER IF EXISTS trigger_auto_complete_interview
  ON candidate_evaluations;

CREATE TRIGGER trigger_auto_complete_interview
  AFTER INSERT ON candidate_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION auto_complete_interview_from_evaluation();

COMMENT ON TRIGGER trigger_auto_complete_interview
  ON candidate_evaluations IS
  'Auto-complete interview when evaluation is submitted';


-- 9. CREATE VIEW FOR INTERVIEW NOTIFICATION STATUS
-- ==================================================

CREATE OR REPLACE VIEW interview_notification_status AS
SELECT
  s.id,
  c.full_name as candidate_name,
  a.position,
  s.interview_round,
  (s.scheduled_date + s.scheduled_time::TIME)::TIMESTAMPTZ as interview_date,
  s.interviewer_name,
  s.interviewer_email,
  s.created_at,
  s.notification_sent_at,
  s.reminder_sent_at,
  s.completed_at,
  CASE
    WHEN s.completed_at IS NOT NULL THEN 'COMPLETED'
    WHEN (s.scheduled_date + s.scheduled_time::TIME)::TIMESTAMPTZ < NOW() AND s.completed_at IS NULL THEN 'OVERDUE'
    WHEN s.reminder_sent_at IS NOT NULL THEN 'REMINDED'
    WHEN s.notification_sent_at IS NOT NULL THEN 'NOTIFIED'
    ELSE 'PENDING'
  END as notification_status,
  CASE
    WHEN (s.scheduled_date + s.scheduled_time::TIME)::TIMESTAMPTZ BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
      AND s.reminder_sent_at IS NULL
      THEN true
    ELSE false
  END as needs_reminder
FROM interview_schedules s
INNER JOIN candidates c ON c.id = s.candidate_id
LEFT JOIN applications a ON a.id = s.application_id;

COMMENT ON VIEW interview_notification_status IS
  'Summary view of interview notification status';


-- 10. GRANT PERMISSIONS
-- ======================

GRANT SELECT ON interview_notification_status TO authenticated;

GRANT EXECUTE ON FUNCTION get_pending_interview_reminders TO authenticated;
GRANT EXECUTE ON FUNCTION queue_interview_reminders TO authenticated;
GRANT EXECUTE ON FUNCTION mark_interview_completed TO authenticated;


-- 11. VERIFICATION & SETUP INSTRUCTIONS
-- =======================================

DO $$
DECLARE
  trigger_count INTEGER;
  function_count INTEGER;
BEGIN
  -- Count triggers
  SELECT COUNT(*) INTO trigger_count
  FROM pg_trigger
  WHERE tgname IN (
    'trigger_queue_interview_notification',
    'trigger_auto_complete_interview'
  );

  -- Count functions
  SELECT COUNT(*) INTO function_count
  FROM pg_proc
  WHERE proname IN (
    'queue_interview_notification',
    'get_pending_interview_reminders',
    'queue_interview_reminders',
    'mark_interview_completed',
    'auto_complete_interview_from_evaluation'
  );

  RAISE NOTICE '✅ Interview notification system migration completed';
  RAISE NOTICE '📊 Created % triggers', trigger_count;
  RAISE NOTICE '📊 Created % functions', function_count;
  RAISE NOTICE '';
  RAISE NOTICE '🔧 SETUP INSTRUCTIONS:';
  RAISE NOTICE '1. Set up cron job to call queue_interview_reminders() daily';
  RAISE NOTICE '   Example: SELECT queue_interview_reminders();';
  RAISE NOTICE '2. Process notification_queue in your application';
  RAISE NOTICE '3. Test by creating an interview schedule';
  RAISE NOTICE '';
  RAISE NOTICE '📧 Email templates required:';
  RAISE NOTICE '   - TEMPLATE_INTERVIEWER_ASSIGNMENT ✅';
  RAISE NOTICE '   - TEMPLATE_INTERVIEWER_REMINDER ✅';
  RAISE NOTICE '   - TEMPLATE_EVALUATION_COMPLETED_NOTIFY ✅';
END $$;
