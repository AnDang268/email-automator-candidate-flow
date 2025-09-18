-- FINAL TEMPLATE FIX - REMOVE CONTACT SECTION AND ** MARKERS
-- Date: 2025-09-18
-- Purpose: Fix templates based on hr_email_rules_updated (1).md:
-- 1. Remove ALL "Liên hệ:" sections from templates
-- 2. Remove ** markers from template text (variables auto-bold via EmailFormatConverter)
-- 3. Ensure clean template structure ending with signature only
-- 4. Follow exact format from hr_email_rules_updated (1).md

-- TEMPLATE_INTERVIEW_INVITATION - Clean version with NO contact section
UPDATE email_templates SET
    subject_template = 'Mời phỏng vấn - {{position}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng cảm ơn {{candidateName}} đã quan tâm và gửi hồ sơ ứng tuyển vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét hồ sơ của {{candidateName}}, chúng tôi rất vui mừng thông báo rằng {{candidateName}} đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:

Thời gian: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}
Người liên hệ khi phỏng vấn: Trần Thùy Ngọc – 0919 534 349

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

-- TEMPLATE_JOB_OFFER - Clean version with NO contact section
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

-- Fix all other templates - remove ** markers and contact sections
UPDATE email_templates SET
    body_template = REGEXP_REPLACE(body_template, 'Liên hệ:.*Email:.*\|.*\|.*', '', 'g'),
    body_template = REGEXP_REPLACE(body_template, 'Liên hệ:[^T]*Trân trọng,', 'Trân trọng,', 'g'),
    body_template = REGEXP_REPLACE(body_template, '\*\*([^*]+)\*\*', '$1', 'g'),
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);

-- TEMPLATE_POLITE_REJECTION - Clean version
UPDATE email_templates SET
    subject_template = 'Kết quả ứng tuyển - {{position}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng cảm ơn {{candidateName}} đã quan tâm và ứng tuyển vị trí {{position}} tại Công ty TNHH Kiên Thành Tín.

Thông qua quá trình xem xét hồ sơ và phỏng vấn, Công ty rất tiếc thông báo rằng chúng tôi không thể tiếp tục với đơn ứng tuyển của {{candidateName}} cho vị trí này.

Chúng tôi đánh giá cao sự quan tâm và thời gian {{candidateName}} đã dành cho quá trình ứng tuyển. Hồ sơ của {{candidateName}} sẽ được lưu trong hệ thống để tham khảo cho các cơ hội tương lai phù hợp.

Chúng tôi chúc {{candidateName}} sức khỏe và thành công trong sự nghiệp.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN',
    variables = '["candidateName", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_POLITE_REJECTION';

-- TEMPLATE_WELCOME - Clean version
UPDATE email_templates SET
    subject_template = 'Chào mừng {{candidateName}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Thay mặt toàn thể cán bộ nhân viên Công ty TNHH Kiên Thành Tín, chúng tôi xin chào mừng {{candidateName}} chính thức trở thành thành viên của đại gia đình Kiên Thành Tín!

Chúng tôi tin tưởng rằng với kinh nghiệm và năng lực của mình, {{candidateName}} sẽ đóng góp tích cực vào sự phát triển chung của công ty và đạt được nhiều thành công trong công việc.

Thông tin quan trọng:

Ngày bắt đầu làm việc: {{startDate}}
Vị trí: {{position}}
Phòng ban: {{department}}
Người quản lý trực tiếp: {{manager}}

Trong những ngày đầu tiên, đội ngũ nhân sự và các đồng nghiệp sẽ hỗ trợ {{candidateName}} làm quen với môi trường làm việc, quy trình và văn hóa công ty.

Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ gì, {{candidateName}} vui lòng liên hệ trực tiếp với Phòng Hành chính - Nhân sự.

Chúc {{candidateName}} có những trải nghiệm làm việc thú vị và đạt được nhiều thành công tại Kiên Thành Tín!

Trân trọng,

Phòng Hành chính - Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN',
    variables = '["candidateName", "position", "startDate", "department", "manager"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_WELCOME';

-- VERIFICATION: Check all cleaned templates
SELECT
    template_code,
    template_name,
    subject_template,
    LEFT(body_template, 200) as body_preview,
    variables,
    CASE
        WHEN body_template LIKE '%Liên hệ:%' THEN '❌ HAS_CONTACT_SECTION'
        WHEN body_template LIKE '%**%' THEN '❌ HAS_BOLD_MARKERS'
        WHEN body_template LIKE 'Kính gửi: Anh/Chị {{candidateName}},%' THEN '✅ CLEAN_FORMAT'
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
    'TEMPLATES_CLEANED' as status,
    COUNT(*) as total_templates,
    COUNT(CASE WHEN body_template NOT LIKE '%Liên hệ:%' THEN 1 END) as no_contact_section_count,
    COUNT(CASE WHEN body_template NOT LIKE '%**%' THEN 1 END) as no_bold_markers_count,
    COUNT(CASE WHEN body_template LIKE 'Kính gửi: Anh/Chị {{candidateName}},%' THEN 1 END) as correct_greeting_count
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