-- ================================================================
-- MIGRATION: Fix Calendar Event Trigger - Missing Columns Bug
-- ================================================================
-- Problem: The auto_create_calendar_event_for_interview() trigger
-- references NEW.candidate_name and NEW.position which don't exist
-- in interview_schedules table
--
-- Solution: JOIN with candidates and applications tables to get the data
-- Date: 2025-11-17
-- ================================================================

-- Drop old trigger first
DROP TRIGGER IF EXISTS trigger_auto_create_calendar_event_for_interview
  ON interview_schedules;

-- Recreate the function to fetch candidate info from related tables
CREATE OR REPLACE FUNCTION auto_create_calendar_event_for_interview()
RETURNS TRIGGER AS $$
DECLARE
  v_candidate_name TEXT;
  v_position TEXT;
  v_candidate_email TEXT;
BEGIN
  -- Fetch candidate info from candidates table
  SELECT
    c.full_name,
    COALESCE(c.position_applied, 'Vị trí ứng tuyển'),
    c.email
  INTO v_candidate_name, v_position, v_candidate_email
  FROM candidates c
  WHERE c.id = NEW.candidate_id;

  -- If candidate not found, use defaults
  IF v_candidate_name IS NULL THEN
    v_candidate_name := 'Ứng viên';
    v_position := 'Vị trí ứng tuyển';
    v_candidate_email := '';
  END IF;

  -- Map interview round to Vietnamese label
  DECLARE
    v_round_label TEXT;
  BEGIN
    v_round_label := CASE NEW.interview_round
      WHEN 'interview_r1' THEN 'Vòng 1'
      WHEN 'interview_r2' THEN 'Vòng 2'
      WHEN 'phone_interview' THEN 'Phỏng vấn điện thoại'
      WHEN 'screening' THEN 'Sàng lọc'
      ELSE NEW.interview_round
    END;

    -- Create calendar event for interview with proper data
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
      related_entity_type,
      related_entity_id,
      reminders,
      created_by,
      status
    ) VALUES (
      'Phỏng vấn ' || v_round_label || ': ' || v_candidate_name || ' - ' || v_position,
      E'**Ứng viên**: ' || v_candidate_name || E'\n' ||
      E'**Vị trí**: ' || v_position || E'\n' ||
      E'**Vòng phỏng vấn**: ' || v_round_label || E'\n' ||
      E'**Người phỏng vấn**: ' || NEW.interviewer_name || E'\n' ||
      E'**Thời gian**: ' || NEW.duration_minutes || E' phút\n' ||
      E'**Hình thức**: ' || NEW.location_type || E'\n\n' ||
      CASE WHEN NEW.notes IS NOT NULL THEN E'**Ghi chú phỏng vấn**: ' || NEW.notes || E'\n\n' ELSE '' END ||
      E'---\n' ||
      E'📌 **Nguồn**: Tự động tạo từ lịch phỏng vấn\n' ||
      E'📅 **Mã lịch phỏng vấn**: ' || NEW.id::text || E'\n' ||
      E'🕐 **Tạo lúc**: ' || to_char(NOW(), 'DD/MM/YYYY HH24:MI'),
      'interview',
      NEW.scheduled_date,
      NEW.scheduled_time,
      NEW.scheduled_date,
      (NEW.scheduled_time::time + (NEW.duration_minutes || ' minutes')::interval)::time,
      NEW.location,
      NEW.location_type,
      NEW.meeting_link,
      NEW.created_by,
      COALESCE(
        (SELECT full_name FROM users WHERE id = NEW.created_by),
        'HR Department'
      ),
      COALESCE(
        (SELECT email FROM users WHERE id = NEW.created_by),
        'nhansu@kienthanhtin.com'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'email', NEW.interviewer_email,
          'name', NEW.interviewer_name,
          'status', 'pending'
        ),
        CASE
          WHEN v_candidate_email IS NOT NULL AND v_candidate_email != '' THEN
            jsonb_build_object(
              'email', v_candidate_email,
              'name', v_candidate_name,
              'status', 'pending'
            )
          ELSE NULL
        END
      ) - NULL, -- Remove NULL from array
      NEW.id,
      NEW.candidate_id,
      NEW.application_id,
      'interview_schedule',
      NEW.id,
      '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb,
      NEW.created_by,
      'scheduled'
    );

    RAISE NOTICE '✅ Created calendar event for interview schedule % (Candidate: %, Position: %)', NEW.id, v_candidate_name, v_position;
  END;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the interview schedule creation
  RAISE WARNING '⚠️ Failed to auto-create calendar event for interview %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-create the trigger
CREATE TRIGGER trigger_auto_create_calendar_event_for_interview
  AFTER INSERT ON interview_schedules
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_calendar_event_for_interview();

-- Add comment
COMMENT ON FUNCTION auto_create_calendar_event_for_interview() IS
  'Automatically creates a calendar event when an interview is scheduled. Fixed to properly fetch candidate info from candidates table.';

-- ================================================================
-- VERIFICATION
-- ================================================================

DO $$
BEGIN
  -- Check if trigger exists
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trigger_auto_create_calendar_event_for_interview'
  ) THEN
    RAISE NOTICE '✅ Trigger recreated successfully';
  ELSE
    RAISE WARNING '❌ Trigger not found';
  END IF;

  -- Check if function exists
  IF EXISTS (
    SELECT 1 FROM pg_proc
    WHERE proname = 'auto_create_calendar_event_for_interview'
  ) THEN
    RAISE NOTICE '✅ Function updated successfully';
  ELSE
    RAISE WARNING '❌ Function not found';
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '🔧 Fix applied: Calendar event trigger now properly fetches';
  RAISE NOTICE '   candidate_name and position from candidates table';
  RAISE NOTICE '   instead of non-existent columns in interview_schedules';
END $$;
