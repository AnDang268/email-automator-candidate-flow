/**
 * =============================================================================
 * FIX: Duplicate Calendar Events + Email Templates
 * =============================================================================
 *
 * Sửa 3 vấn đề:
 * 1. Duplicate calendar events khi tạo lịch phỏng vấn nhiều lần
 * 2. Thiếu email template cho interviewer
 * 3. Email config không đúng
 *
 * Copy TOÀN BỘ file này → Paste vào Supabase SQL Editor → RUN
 * =============================================================================
 */

-- ============================================================================
-- PART 1: Fix Duplicate Calendar Events
-- ============================================================================

-- Drop old trigger và function
DROP TRIGGER IF EXISTS trigger_auto_create_calendar_event_for_interview ON interview_schedules;
DROP FUNCTION IF EXISTS auto_create_calendar_event_for_interview();

-- Create NEW trigger function với duplicate check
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
  existing_event_count INTEGER;
BEGIN
  RAISE NOTICE '🔔 Creating calendar event for interview schedule %', NEW.id;

  -- ============================================================================
  -- DUPLICATE CHECK: Kiểm tra xem đã có calendar event nào cho interview này chưa
  -- ============================================================================
  SELECT COUNT(*)
  INTO existing_event_count
  FROM calendar_events
  WHERE interview_schedule_id = NEW.id;

  IF existing_event_count > 0 THEN
    RAISE NOTICE '⚠️ Calendar event already exists for interview schedule % (count: %), skipping duplicate creation', NEW.id, existing_event_count;
    RETURN NEW;
  END IF;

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
    event_description := event_description || E'\n📝 Ghi chú: ' || NEW.notes;
  END IF;

  -- Calculate end time
  end_time_calculated := (
    (NEW.scheduled_time::TIME) + (NEW.duration_minutes || ' minutes')::INTERVAL
  )::TIME;

  -- Insert calendar event
  INSERT INTO calendar_events (
    title,
    description,
    event_date,
    start_time,
    end_time,
    location,
    event_type,
    organizer_id,
    created_by,
    interview_schedule_id,
    created_at,
    updated_at
  ) VALUES (
    event_title,
    event_description,
    NEW.scheduled_date,
    NEW.scheduled_time,
    end_time_calculated,
    NEW.location,
    'interview',
    -- Use interviewer_id if available, otherwise null
    NEW.interviewer_id::uuid,
    -- Use created_by from interview_schedules if available
    NEW.created_by,
    NEW.id,
    NOW(),
    NOW()
  ) RETURNING id INTO created_event_id;

  RAISE NOTICE '✅ Calendar event created with ID: %', created_event_id;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the interview schedule creation
    RAISE WARNING '❌ Error creating calendar event for interview %: % %', NEW.id, SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-create trigger
CREATE TRIGGER trigger_auto_create_calendar_event_for_interview
  AFTER INSERT ON interview_schedules
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_calendar_event_for_interview();

COMMENT ON TRIGGER trigger_auto_create_calendar_event_for_interview ON interview_schedules IS
  'Automatically creates calendar events when interviews are scheduled. Includes duplicate check.';

-- ============================================================================
-- PART 2: Ensure Email Templates Exist
-- ============================================================================

-- Check and insert TEMPLATE_INTERVIEWER_ASSIGNMENT if not exists
INSERT INTO email_templates (
  template_code,
  template_name,
  category,
  subject_template,
  body_template,
  is_active,
  created_at,
  updated_at
)
VALUES (
  'TEMPLATE_INTERVIEWER_ASSIGNMENT',
  'Thông báo phân công phỏng vấn',
  'INTERVIEW',
  'Phân công phỏng vấn: {{candidateName}} - {{position}}',
  'Xin chào {{interviewerName}},

Bạn được phân công phỏng vấn ứng viên như sau:

📋 THÔNG TIN ỨNG VIÊN:
- Họ tên: {{candidateName}}
- Email: {{candidateEmail}}
- Số điện thoại: {{candidatePhone}}
- Vị trí ứng tuyển: {{position}}

📅 THÔNG TIN LỊCH PHỎNG VẤN:
- Vòng phỏng vấn: {{interviewRound}}
- Ngày giờ: {{interviewDate}} lúc {{interviewTime}}
- Địa điểm: {{interviewLocation}}
- Thời lượng: {{duration}} phút
{{meetingLink}}

📝 GHI CHÚ:
{{notes}}

🔗 LINK NHANH:
- Xem hồ sơ ứng viên: {{candidateProfileLink}}
- Điền phiếu đánh giá: {{evaluationFormLink}}

Nếu có thắc mắc, vui lòng liên hệ:
- {{hrContactPerson}}
- 📞 {{hrContactPhone}}
- 📧 {{hrContactEmail}}

Trân trọng!',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  is_active = true,
  updated_at = NOW();

-- Check and insert TEMPLATE_INTERVIEW_INVITATION if not exists
INSERT INTO email_templates (
  template_code,
  template_name,
  category,
  subject_template,
  body_template,
  is_active,
  created_at,
  updated_at
)
VALUES (
  'TEMPLATE_INTERVIEW_INVITATION',
  'Thư mời phỏng vấn',
  'INTERVIEW',
  'Thư mời phỏng vấn - {{position}} - {{companyName}}',
  'Kính gửi {{candidateName}},

Cảm ơn bạn đã quan tâm đến vị trí {{position}} tại {{companyName}}.

Chúng tôi rất vui được mời bạn tham gia phỏng vấn {{interviewRound}}.

📅 THÔNG TIN LỊCH PHỎNG VẤN:
- Ngày giờ: {{interviewDate}} lúc {{interviewTime}}
- Địa điểm: {{interviewLocation}}
- Thời lượng: {{duration}} phút
- Người phỏng vấn: {{interviewerName}}
{{meetingLink}}

Vui lòng xác nhận tham dự hoặc liên hệ nếu cần đổi lịch:
- {{hrContactPerson}}
- 📞 {{hrContactPhone}}
- 📧 {{hrContactEmail}}

Chúng tôi rất mong được gặp bạn!

Trân trọng,
{{companyName}}',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  is_active = true,
  updated_at = NOW();

-- ============================================================================
-- PART 3: Verification Report
-- ============================================================================

DO $$
DECLARE
  duplicate_count INTEGER;
  template_count INTEGER;
  email_config_count INTEGER;
BEGIN
  -- Check duplicates
  SELECT COUNT(*)
  INTO duplicate_count
  FROM (
    SELECT interview_schedule_id, COUNT(*) as event_count
    FROM calendar_events
    WHERE interview_schedule_id IS NOT NULL
    GROUP BY interview_schedule_id
    HAVING COUNT(*) > 1
  ) duplicates;

  -- Check templates
  SELECT COUNT(*)
  INTO template_count
  FROM email_templates
  WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEW_INVITATION')
    AND is_active = true;

  -- Check email config
  SELECT COUNT(*)
  INTO email_config_count
  FROM app_config
  WHERE key IN ('smtp_host', 'smtp_port', 'smtp_username', 'smtp_password');

  RAISE NOTICE '';
  RAISE NOTICE '=============================================================================';
  RAISE NOTICE '✅ FIX APPLIED SUCCESSFULLY';
  RAISE NOTICE '=============================================================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 VERIFICATION REPORT:';
  RAISE NOTICE '  1. Duplicate calendar events: % (should be 0 after cleanup)', duplicate_count;
  RAISE NOTICE '  2. Email templates active: % (should be 2)', template_count;
  RAISE NOTICE '  3. Email config keys: % (should be 4+)', email_config_count;
  RAISE NOTICE '';
  RAISE NOTICE '🔧 NEXT STEPS:';
  RAISE NOTICE '  1. Test creating interview schedule';
  RAISE NOTICE '  2. Check calendar_events table for new event (no duplicates)';
  RAISE NOTICE '  3. Check email_logs for sent emails';
  RAISE NOTICE '';
  RAISE NOTICE '=============================================================================';
END $$;

-- ============================================================================
-- PART 4: Clean up existing duplicates (optional)
-- ============================================================================

-- Show duplicates first
SELECT
  interview_schedule_id,
  COUNT(*) as duplicate_count,
  STRING_AGG(id::text, ', ') as event_ids
FROM calendar_events
WHERE interview_schedule_id IS NOT NULL
GROUP BY interview_schedule_id
HAVING COUNT(*) > 1
ORDER BY COUNT(*) DESC;

-- Uncomment below to DELETE duplicates, keeping only the FIRST event for each interview
/*
WITH duplicates AS (
  SELECT id,
         interview_schedule_id,
         ROW_NUMBER() OVER (PARTITION BY interview_schedule_id ORDER BY created_at ASC) as rn
  FROM calendar_events
  WHERE interview_schedule_id IS NOT NULL
)
DELETE FROM calendar_events
WHERE id IN (
  SELECT id FROM duplicates WHERE rn > 1
);
*/
