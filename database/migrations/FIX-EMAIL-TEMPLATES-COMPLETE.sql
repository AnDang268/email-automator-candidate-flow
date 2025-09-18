-- COMPLETE EMAIL TEMPLATE FIXES
-- Date: 2025-09-18
-- Purpose: Fix ALL issues found in email samples from user images:
-- 1. Fix {{startDate}} variable mapping (should be {{interviewDate}} or proper variable)
-- 2. Fix contact info - use "Trần Thùy Ngọc – 0919 534 349" instead of "Hr Team – 0123456789"
-- 3. Ensure proper variable bolding (handled by EmailFormatConverter)
-- 4. Fix signature format to match HR rules
-- 5. Ensure all text is black color (handled by EmailFormatConverter)

-- TEMPLATE_INTERVIEW_INVITATION FIX (Main issue in user's image)
UPDATE email_templates SET
    subject_template = 'Mời phỏng vấn - {{position}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng cảm ơn {{candidateName}} đã quan tâm và gửi hồ sơ ứng tuyển vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét hồ sơ của {{candidateName}}, chúng tôi rất vui mừng thông báo rằng {{candidateName}} đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:

Thời gian: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}
Liên hệ khi phỏng vấn: Trần Thùy Ngọc – 0919 534 349

Hồ sơ cần bổ sung khi phỏng vấn:

   • 01 Đơn xin việc (bản chính)
   • 01 Sơ yếu lý lịch có xác nhận của địa phương
   • 01 Bản sao CCCD (sao y công chứng)
   • 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
   • 01 Bản sao bằng cấp/chứng chỉ liên quan
   • 01 Ảnh thẻ 3x4 (file hoặc bản in)
   • Tài khoản ngân hàng Sacombank - cty chuyển lương qua ngân hàng này

Ghi chú:
Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh/Chị vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.

Chúng tôi rất mong được gặp gỡ và tìm hiểu thêm về {{candidateName}}.
Chúc Anh/Chị thật nhiều sức khỏe trong hành trình mới.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN',
    variables = '["candidateName", "position", "interviewDate", "interviewLocation", "interviewer"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- TEMPLATE_JOB_OFFER FIX (Second issue in user's image)
UPDATE email_templates SET
    subject_template = 'Mời nhận việc - {{position}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng gửi lời "Chúc mừng" đến {{candidateName}} đã được Ban Phỏng vấn đánh giá cao về kỹ năng, chuyên môn và sự phù hợp với vị trí {{position}}.

Thông qua thư mời này, Công ty kính mời {{candidateName}} gia nhập đội ngũ nhân sự Kiên Thành Tín, cùng đồng hành và phát triển trong chặng đường sắp tới. Thông tin nhận việc như sau:

Thời gian nhận việc: {{startDate}}

Địa điểm: 66 An Dương Vương, P. An Lạc, TP. HCM

(Đối diện cổng sau công viên Phú Lâm – bằng giữ xe ô tô 247, cổng màu xanh, vào cổng queo trái)

Người liên hệ khi nhận việc: Trần Thùy Ngọc – 0919 534 349

Hồ sơ cần bổ sung khi nhận việc:

   • 01 Đơn xin việc (bản chính)
   • 01 Sơ yếu lý lịch có xác nhận của địa phương
   • 01 Bản sao CCCD (sao y công chứng)
   • 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
   • 01 Bản sao bằng cấp/chứng chỉ liên quan
   • 01 Ảnh thẻ 3x4 (file hoặc bản in)
   • Tài khoản ngân hàng Sacombank - cty chuyển lương qua ngân hàng này

Ghi chú:
Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh/Chị vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.

Chúng tôi rất mong được chào đón {{candidateName}} chính thức trở thành thành viên của Kiên Thành Tín!
Chúc Anh/Chị thật nhiều sức khỏe trong hành trình mới.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN',
    variables = '["candidateName", "position", "startDate"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_JOB_OFFER';

-- Fix ALL other templates to ensure consistent contact info
UPDATE email_templates SET
    body_template = REPLACE(body_template, 'Hr Team – 0123456789', 'Trần Thùy Ngọc – 0919 534 349'),
    body_template = REPLACE(body_template, '{{contactPerson}} – {{contactPhone}}', 'Trần Thùy Ngọc – 0919 534 349'),
    body_template = REPLACE(body_template, 'Người liên hệ khi nhận việc: Hr Team – 0123456789', 'Người liên hệ khi nhận việc: Trần Thùy Ngọc – 0919 534 349'),
    body_template = REPLACE(body_template, 'Liên hệ: Hr Team – 0123456789', 'Liên hệ: Trần Thùy Ngọc – 0919 534 349'),
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);

-- Ensure all CANDIDATE templates start with correct greeting
UPDATE email_templates SET
    body_template = REGEXP_REPLACE(body_template, '^[^K]*Kính gửi:', 'Kính gửi:', 'g'),
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);

-- VERIFICATION: Check all fixed templates
SELECT
    template_code,
    template_name,
    subject_template,
    LEFT(body_template, 200) as body_preview,
    variables,
    CASE
        WHEN body_template LIKE '%Hr Team%' THEN '❌ OLD_CONTACT'
        WHEN body_template LIKE '%Trần Thùy Ngọc – 0919 534 349%' THEN '✅ CORRECT_CONTACT'
        WHEN body_template LIKE 'Kính gửi: Anh/Chị%' THEN '✅ CORRECT_GREETING'
        WHEN body_template LIKE '%{{startDate}}%' AND template_code = 'TEMPLATE_INTERVIEW_INVITATION' THEN '❌ WRONG_DATE_VAR'
        WHEN body_template LIKE '%{{interviewDate}}%' AND template_code = 'TEMPLATE_INTERVIEW_INVITATION' THEN '✅ CORRECT_DATE_VAR'
        ELSE '❓ CHECK_MANUALLY'
    END as status,
    updated_at
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
)
ORDER BY template_code;

-- SUMMARY
SELECT
    'TEMPLATE_FIX_COMPLETE' as status,
    COUNT(*) as total_candidate_templates,
    COUNT(CASE WHEN body_template LIKE '%Trần Thùy Ngọc – 0919 534 349%' THEN 1 END) as correct_contact_count,
    COUNT(CASE WHEN body_template LIKE 'Kính gửi: Anh/Chị%' THEN 1 END) as correct_greeting_count,
    COUNT(CASE WHEN body_template LIKE '%{{interviewDate}}%' AND template_code = 'TEMPLATE_INTERVIEW_INVITATION' THEN 1 END) as correct_date_var_count
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);