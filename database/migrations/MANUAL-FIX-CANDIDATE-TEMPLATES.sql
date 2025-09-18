-- MANUAL FIX FOR CANDIDATE TEMPLATES
-- Run this directly in Supabase SQL Editor
-- Date: 2025-09-18
-- Purpose: Fix candidate templates to follow HR_Email_Rules_KTT.md

-- 1. Fix TEMPLATE_THANKS_AFTER_INTERVIEW - Remove title, borders, fix format
UPDATE email_templates SET
    subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả trao đổi tại Kiên Thành Tín',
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

-- 2. Fix TEMPLATE_THANKS_INTERN_APPLICANT - Remove title, borders, fix format
UPDATE email_templates SET
    subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển thực tập tại Kiên Thành Tín',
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

-- 3. Fix TEMPLATE_THANKS_APPLICATION - Remove title, borders, fix format
UPDATE email_templates SET
    subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển tại Kiên Thành Tín',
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

-- 4. Fix TEMPLATE_WELCOME - Fix missing space and add bold formatting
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

-- 5. Verification query to check the fixes
SELECT
    template_code,
    template_name,
    LEFT(body_template, 100) as body_preview,
    CASE
        WHEN body_template LIKE 'THÔNG BÁO%' THEN '❌ HAS_TITLE'
        WHEN body_template LIKE 'CHÀO MỪNG BẠN%' THEN '❌ HAS_TITLE'
        WHEN body_template LIKE 'YÊU CẦU ĐẶT%' THEN '❌ HAS_TITLE'
        WHEN body_template LIKE 'KHÔI PHỤC%' THEN '❌ HAS_TITLE'
        WHEN body_template LIKE '%════%' THEN '❌ HAS_BORDERS'
        WHEN body_template LIKE 'Kính gửi:%' THEN '✅ CORRECT_FORMAT'
        ELSE '❓ UNKNOWN'
    END as format_status,
    LENGTH(body_template) as body_length,
    updated_at
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION',
    'TEMPLATE_WELCOME',
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER'
)
ORDER BY template_code;

-- 6. Summary report
SELECT
    COUNT(*) as total_candidate_templates,
    COUNT(CASE WHEN body_template LIKE 'Kính gửi:%' THEN 1 END) as correct_format_count,
    COUNT(CASE WHEN body_template LIKE '%THÔNG BÁO%' OR body_template LIKE '%════%' THEN 1 END) as incorrect_format_count
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION',
    'TEMPLATE_WELCOME',
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER'
);