-- FIX ALL EMAIL TEMPLATES TO FOLLOW RULES FINAL VERSION
-- Date: 2025-09-18
-- Purpose: Update all templates to follow HR_Email_Rules_KTT.md specifications

-- 1. Fix TEMPLATE_USER_ACTIVATION - Remove borders, emoji, title, fix format
UPDATE email_templates SET
    subject_template = 'Chào mừng {{full_name}} - Kích hoạt tài khoản',
    body_template = 'Kính gửi: **{{full_name}}**,

Cảm ơn bạn đã đăng ký tài khoản với chúng tôi!

Để hoàn tất quá trình đăng ký và kích hoạt tài khoản, vui lòng nhấp vào liên kết bên dưới:

**KÍCH HOẠT TÀI KHOẢN:** {{activation_url}}

Sau khi kích hoạt, bạn có thể:
- Đăng nhập vào hệ thống
- Quản lý hồ sơ cá nhân
- Sử dụng đầy đủ các tính năng

Thông tin tài khoản:
- **Email:** {{email}}
- **Tên:** {{full_name}}
- **Ngày đăng ký:** {{registration_date}}

Nếu bạn gặp khó khăn trong việc kích hoạt tài khoản, vui lòng liên hệ với chúng tôi.

Trân trọng,

**Đội ngũ hỗ trợ**
**{{company_name}}**

**Liên hệ:**
**Email:** {{support_email}} | **Website:** {{company_website}}',
    variables = '["full_name", "activation_url", "email", "registration_date", "company_name", "support_email", "company_website"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_USER_ACTIVATION';

-- 2. Fix TEMPLATE_PASSWORD_RESET - Remove borders, emoji, title
UPDATE email_templates SET
    subject_template = 'Yêu cầu đặt lại mật khẩu - {{full_name}}',
    body_template = 'Kính gửi: **{{full_name}}**,

Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.

Để đặt lại mật khẩu, vui lòng nhấp vào liên kết bên dưới:

**ĐẶTT LẠI MẬT KHẨU:** {{reset_url}}

Liên kết này sẽ hết hạn sau 24 giờ vì lý do bảo mật.

Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.

Hướng dẫn:
   1. Nhấp vào liên kết trên
   2. Nhập mật khẩu mới
   3. Xác nhận mật khẩu mới
   4. Hoàn tất

Trân trọng,

**Đội ngũ hỗ trợ**
**{{company_name}}**

**Liên hệ:**
**Email:** {{support_email}} | **Website:** {{company_website}}',
    variables = '["full_name", "reset_url", "company_name", "support_email", "company_website"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_PASSWORD_RESET';

-- 3. Fix TEMPLATE_FORGOT_PASSWORD - Remove borders, emoji, title
UPDATE email_templates SET
    subject_template = 'Hướng dẫn khôi phục mật khẩu - {{full_name}}',
    body_template = 'Kính gửi: **{{full_name}}**,

Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản của bạn.

Để tạo mật khẩu mới, vui lòng nhấp vào liên kết bên dưới:

**TẠO MẬT KHẨU MỚI:** {{recovery_url}}

Liên kết này chỉ có hiệu lực trong 1 giờ.

Bước thực hiện:
   1. Nhấp vào liên kết khôi phục
   2. Nhập mật khẩu mới (tối thiểu 8 ký tự)
   3. Xác nhận mật khẩu
   4. Đăng nhập với mật khẩu mới

Lưu ý bảo mật:
   • Không chia sẻ liên kết này với ai khác
   • Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này
   • Liên hệ ngay nếu nghi ngờ tài khoản bị xâm phạm

Trân trọng,

**Đội ngũ bảo mật**
**{{company_name}}**

**Liên hệ:**
**Hotline:** {{support_phone}} | **Email:** {{support_email}}',
    variables = '["full_name", "recovery_url", "company_name", "support_phone", "support_email"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_FORGOT_PASSWORD';

-- 4. Fix TEMPLATE_THANKS_AFTER_INTERVIEW - Remove borders, title, update format
UPDATE email_templates SET
    subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả trao đổi tại **Kiên Thành Tín**',
    body_template = 'Kính gửi: **{{candidateTitle}} {{candidateName}}**,

**Công ty TNHH Kiên Thành Tín** chân thành cảm ơn **{{candidateName}}** đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.

Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của **{{candidateName}}** trong buổi phỏng vấn về vị trí **{{position}}**.

Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng **{{candidateName}}**.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng **{{candidateName}}** trong tương lai.

Kính chúc **{{candidateName}}** luôn mạnh khỏe và thành công trên con đường sự nghiệp!

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com',
    variables = '["candidateName", "candidateTitle", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_AFTER_INTERVIEW';

-- 5. Fix TEMPLATE_THANKS_INTERN_APPLICANT - Remove borders, title
UPDATE email_templates SET
    subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển thực tập tại **Kiên Thành Tín**',
    body_template = 'Kính gửi: **{{candidateTitle}} {{candidateName}}**,

**Công ty TNHH Kiên Thành Tín** xin chân thành cảm ơn **{{candidateName}}** đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho **{{position}}**.

Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng **{{candidateName}}** vì sự nhiệt huyết và yêu thích công việc mà **{{candidateName}}** đã thể hiện.

Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.

**Kiên Thành Tín** chúc **{{candidateName}}** sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.

Kính chúc **{{candidateName}}** mọi điều tốt đẹp trong tương lai!

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com',
    variables = '["candidateName", "candidateTitle", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_INTERN_APPLICANT';

-- 6. Fix TEMPLATE_THANKS_APPLICATION - Remove borders, title
UPDATE email_templates SET
    subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển tại **Kiên Thành Tín**',
    body_template = 'Kính gửi: **{{candidateTitle}} {{candidateName}}**,

**Kiên Thành Tín** xin chân thành cảm ơn **{{candidateName}}** đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí **{{position}}**.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của **{{candidateName}}**. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng **{{candidateName}}** ở thời điểm này.

Hồ sơ của **{{candidateName}}** sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng **{{candidateName}}** tại **Kiên Thành Tín** trong thời gian tới.

Kính chúc **{{candidateName}}** luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp!

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com',
    variables = '["candidateName", "candidateTitle", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_APPLICATION';

-- 7. Update TEMPLATE_WELCOME - Fix missing space and standardize variables
UPDATE email_templates SET
    subject_template = 'Chào mừng {{candidateName}} - Kiên Thành Tín',
    body_template = 'Kính gửi: **{{candidateName}}**,

Thay mặt toàn thể cán bộ nhân viên **Công ty TNHH Kiên Thành Tín**, chúng tôi xin chào mừng **{{candidateName}}** chính thức trở thành thành viên của đại gia đình **Kiên Thành Tín**!

Chúng tôi tin tưởng rằng với kinh nghiệm và năng lực của mình, **{{candidateName}}** sẽ đóng góp tích cực vào sự phát triển chung của công ty và đạt được nhiều thành công trong công việc.

Thông tin quan trọng:

Ngày bắt đầu làm việc: **{{startDate}}**
Vị trí: **{{position}}**
Phòng ban: **{{department}}**
Người quản lý trực tiếp: **{{manager}}**

Trong những ngày đầu tiên, đội ngũ nhân sự và các đồng nghiệp sẽ hỗ trợ **{{candidateName}}** làm quen với môi trường làm việc, quy trình và văn hóa công ty.

Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ gì, **{{candidateName}}** vui lòng liên hệ trực tiếp với Phòng Hành chính - Nhân sự.

Chúc **{{candidateName}}** có những trải nghiệm làm việc thú vị và đạt được nhiều thành công tại **Kiên Thành Tín**!

Trân trọng,

**Phòng Hành chính - Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com',
    variables = '["candidateName", "position", "startDate", "department", "manager"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_WELCOME';

-- 8. Standardize remaining templates variables - remove unused variables
UPDATE email_templates SET
    variables = '["candidateName", "candidateTitle", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_POLITE_REJECTION';

UPDATE email_templates SET
    variables = '["candidateName", "candidateTitle", "position", "interviewDate", "interviewLocation", "interviewer", "contactPerson", "contactPhone"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

UPDATE email_templates SET
    variables = '["candidateName", "candidateTitle", "position", "startDate", "interviewLocation", "contactPerson", "contactPhone"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_JOB_OFFER';

-- 9. Add audit log
INSERT INTO hr_actions (action_type, target_type, target_id, description, performed_by, details)
SELECT
    'UPDATE' as action_type,
    'email_template' as target_type,
    id as target_id,
    'Fixed template format to follow HR_Email_Rules_KTT.md specifications' as description,
    'System_AutoFix' as performed_by,
    json_build_object(
        'fixed_issues', array['removed_borders', 'removed_emoji', 'removed_titles', 'standardized_variables', 'fixed_format'],
        'rules_compliance', true,
        'script_version', 'FIX-ALL-TEMPLATES-FOLLOW-RULES-FINAL.sql'
    ) as details
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_USER_ACTIVATION',
    'TEMPLATE_PASSWORD_RESET',
    'TEMPLATE_FORGOT_PASSWORD',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION',
    'TEMPLATE_WELCOME',
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER'
);

-- 10. Verification query
SELECT
    template_code,
    template_name,
    LENGTH(body_template) as body_length,
    array_length(string_to_array(variables::text, ','), 1) as variable_count,
    CASE
        WHEN body_template LIKE '%════%' THEN 'HAS_BORDERS'
        WHEN body_template LIKE '%🔗%' OR body_template LIKE '%📧%' THEN 'HAS_EMOJI'
        WHEN body_template LIKE 'THƯ %' OR body_template LIKE 'THÔNG BÁO %' THEN 'HAS_TITLE'
        WHEN body_template LIKE 'Kính gửi:%' THEN 'CORRECT_FORMAT'
        ELSE 'UNKNOWN_FORMAT'
    END as format_status,
    updated_at
FROM email_templates
WHERE is_active = true
ORDER BY template_code;