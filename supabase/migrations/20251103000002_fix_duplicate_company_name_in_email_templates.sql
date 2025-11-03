-- Fix Duplicate Company Name in Email Templates
--
-- Problem: TEMPLATE_INTERVIEW_INVITATION has {{companyName}} variable appearing twice:
--   1. In body: "Bộ phận Hành chính – Nhân sự {{companyName}} trân trọng..."
--   2. In signature: "Phòng Nhân sự\nBộ phận Hành chính – Nhân sự\n{{companyName}}"
--
-- This causes duplicate "CÔNG TY TNHH KIÊN THÀNH TÍN" in emails.
--
-- Solution: Replace first occurrence with hardcoded company name,
-- keep variable only in signature (as per docs/HR_Email_Templates_KTT.md)

-- Step 1: Show current template
DO $$
DECLARE
  current_body TEXT;
  occurrence_count INTEGER;
BEGIN
  SELECT body_template INTO current_body
  FROM email_templates
  WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

  IF current_body IS NOT NULL THEN
    -- Count occurrences
    occurrence_count := (LENGTH(current_body) - LENGTH(REPLACE(current_body, '{{companyName}}', ''))) / LENGTH('{{companyName}}');

    RAISE NOTICE '🔍 Current TEMPLATE_INTERVIEW_INVITATION status:';
    RAISE NOTICE '  - Body length: % chars', LENGTH(current_body);
    RAISE NOTICE '  - {{companyName}} occurrences: %', occurrence_count;

    IF occurrence_count > 1 THEN
      RAISE NOTICE '⚠️  Duplicate found! Will fix...';
    END IF;
  END IF;
END $$;

-- Step 2: Fix TEMPLATE_INTERVIEW_INVITATION
UPDATE email_templates
SET body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng cảm ơn {{candidateName}} đã quan tâm và gửi hồ sơ ứng tuyển vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét hồ sơ của {{candidateName}}, chúng tôi rất vui mừng thông báo rằng {{candidateName}} đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:
Thời gian phỏng vấn: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}

Lưu ý quan trọng:

   • Vui lòng có mặt trước 15 phút so với giờ hẹn
   • Mang theo CV bản gốc và các giấy tờ liên quan
   • Trang phục lịch sự, chuyên nghiệp
   • Nếu có thay đổi lịch trình, vui lòng liên hệ trước

Chúng tôi rất mong được gặp gỡ và tìm hiểu thêm về {{candidateName}}. Hy vọng buổi phỏng vấn sẽ diễn ra thuận lợi và thành công.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- Step 3: Verify fix
DO $$
DECLARE
  fixed_body TEXT;
  occurrence_count INTEGER;
  has_hardcoded BOOLEAN;
BEGIN
  SELECT body_template INTO fixed_body
  FROM email_templates
  WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

  IF fixed_body IS NOT NULL THEN
    -- Count variable occurrences
    occurrence_count := (LENGTH(fixed_body) - LENGTH(REPLACE(fixed_body, '{{companyName}}', ''))) / LENGTH('{{companyName}}');

    -- Check if hardcoded name exists
    has_hardcoded := fixed_body LIKE '%Công ty TNHH Kiên Thành Tín%';

    RAISE NOTICE '✅ Fixed TEMPLATE_INTERVIEW_INVITATION:';
    RAISE NOTICE '  - {{companyName}} occurrences: % (should be 1)', occurrence_count;
    RAISE NOTICE '  - Has hardcoded company name: % (should be true)', has_hardcoded;

    IF occurrence_count = 1 AND has_hardcoded THEN
      RAISE NOTICE '✅ SUCCESS: Template fixed correctly!';
    ELSE
      RAISE WARNING '⚠️  Something wrong with the fix. Please review.';
    END IF;
  END IF;
END $$;

-- Step 4: Check other templates for similar issues
DO $$
DECLARE
  template_rec RECORD;
  occurrence_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '📋 Checking other templates for duplicate {{companyName}}...';

  FOR template_rec IN
    SELECT template_code, body_template
    FROM email_templates
    WHERE template_code != 'TEMPLATE_INTERVIEW_INVITATION'
      AND body_template IS NOT NULL
      AND is_active = true
  LOOP
    occurrence_count := (LENGTH(template_rec.body_template) - LENGTH(REPLACE(template_rec.body_template, '{{companyName}}', ''))) / LENGTH('{{companyName}}');

    IF occurrence_count > 1 THEN
      RAISE NOTICE '⚠️  %: % occurrences of {{companyName}}', template_rec.template_code, occurrence_count;
    END IF;
  END LOOP;

  RAISE NOTICE '✅ Duplicate check complete.';
END $$;
