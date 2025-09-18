-- 🎯 FIX TEMPLATES THEO RULES - HR_Email_Rules_KTT.md
-- Run this in Supabase SQL Editor

-- 1. Fix Template: Cảm ơn sau phỏng vấn (follow rules)
UPDATE email_templates
SET
  template_name = 'Thông báo kết quả phỏng vấn',
  subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả phỏng vấn tại Kiên Thành Tín',
  body_template =
    'Kính gửi: **{{candidateTitle}} {{candidateName}}**,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**CÔNG TY TNHH KIÊN THÀNH TÍN** chân thành cảm ơn **{{candidateTitle}}** đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của **{{candidateTitle}}** trong buổi phỏng vấn về vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{position}}**' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng **{{candidateTitle}}**.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng **{{candidateTitle}}** trong tương lai.' || chr(13) || chr(10) ||
    'Kính chúc **{{candidateTitle}}** luôn mạnh khỏe và thành công trên con đường sự nghiệp!' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{hrManagerName}}**, **{{hrManagerTitle}}**' || chr(13) || chr(10) ||
    '**Bộ phận Hành chính – Nhân sự**' || chr(13) || chr(10) ||
    '**{{companyName}}**' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**Liên hệ:**' || chr(13) || chr(10) ||
    '**Email:** {{companyEmail}} | **Điện thoại:** {{companyPhone}} | **Website:** {{companyWebsite}}',
  variables = '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_AFTER_INTERVIEW';

-- 2. Fix Template: Cảm ơn thực tập sinh (follow rules)
UPDATE email_templates
SET
  template_name = 'Thông báo kết quả ứng tuyển thực tập',
  subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả thực tập tại Kiên Thành Tín',
  body_template =
    'Kính gửi: **{{candidateTitle}} {{candidateName}}**,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**CÔNG TY TNHH KIÊN THÀNH TÍN** xin chân thành cảm ơn **{{candidateTitle}}** đã dành thời gian và nỗ lực để ứng tuyển vào chương trình thực tập cho vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{position}}**' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng **{{candidateTitle}}** vì sự nhiệt huyết và yêu thích công việc mà **{{candidateTitle}}** đã thể hiện.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{companyName}}** chúc **{{candidateTitle}}** sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Cảm ơn **{{candidateTitle}}** một lần nữa và chúc **{{candidateTitle}}** mọi điều tốt đẹp trong tương lai!' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{hrManagerName}}**, **{{hrManagerTitle}}**' || chr(13) || chr(10) ||
    '**Bộ phận Hành chính – Nhân sự**' || chr(13) || chr(10) ||
    '**{{companyName}}**' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**Liên hệ:**' || chr(13) || chr(10) ||
    '**Email:** {{companyEmail}} | **Điện thoại:** {{companyPhone}} | **Website:** {{companyWebsite}}',
  variables = '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_INTERN_APPLICANT';

-- 3. Fix Template: Cảm ơn ứng tuyển chung (follow rules)
UPDATE email_templates
SET
  template_name = 'Thông báo kết quả ứng tuyển',
  subject_template = 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển tại Kiên Thành Tín',
  body_template =
    'Kính gửi: **{{candidateTitle}} {{candidateName}}**,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{companyName}}** xin chân thành cảm ơn **{{candidateTitle}}** đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{position}}**' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của **{{candidateTitle}}**. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng **{{candidateTitle}}** ở thời điểm này.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Hồ sơ của **{{candidateTitle}}** sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng **{{candidateTitle}}** tại **{{companyName}}** trong thời gian tới.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Một lần nữa, cảm ơn **{{candidateTitle}}** đã quan tâm đến công ty.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Chúc **{{candidateTitle}}** luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**{{hrManagerName}}**, **{{hrManagerTitle}}**' || chr(13) || chr(10) ||
    '**Bộ phận Hành chính – Nhân sự**' || chr(13) || chr(10) ||
    '**{{companyName}}**' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '**Liên hệ:**' || chr(13) || chr(10) ||
    '**Email:** {{companyEmail}} | **Điện thoại:** {{companyPhone}} | **Website:** {{companyWebsite}}',
  variables = '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_APPLICATION';

-- Verify updates
SELECT
  template_code,
  template_name,
  subject_template,
  updated_at
FROM email_templates
WHERE template_code IN (
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'TEMPLATE_THANKS_APPLICATION'
)
ORDER BY template_name;