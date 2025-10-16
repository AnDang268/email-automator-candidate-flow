-- 🎯 UPDATE 3 NEW TEMPLATES TO MATCH JOB_OFFER FORMAT
-- Run this in Supabase SQL Editor to update templates

-- 1. Update Template: Cảm ơn sau phỏng vấn (match JOB_OFFER format)
UPDATE email_templates
SET
  template_name = 'Thông báo kết quả phỏng vấn - Từ chối lịch sự',
  subject_template = 'THÔNG BÁO KẾT QUẢ PHỎNG VẤN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  body_template =
    'THÔNG BÁO KẾT QUẢ PHỎNG VẤN' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'CÔNG TY TNHH KIÊN THÀNH TÍN' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Kính gửi: {{candidateTitle}} {{candidateName}},' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Bộ phận Hành chính – Nhân sự thay mặt CÔNG TY TNHH KIÊN THÀNH TÍN chân thành cảm ơn {{candidateTitle}} đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty cho vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '>>> {{position}} <<<' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của {{candidateTitle}} trong buổi phỏng vấn.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'KẾT QUẢ PHỎNG VẤN:' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateTitle}}.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Hồ sơ của {{candidateTitle}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'LỜI CHÚC:' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateTitle}} trong tương lai.' || chr(13) || chr(10) ||
    'KÍNH CHÚC {{candidateTitle}} LUÔN MẠNH KHỎE VÀ THÀNH CÔNG TRÊN CON ĐƯỜNG SỰ NGHIỆP!' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '{{hrManagerName}}, {{hrManagerTitle}}' || chr(13) || chr(10) ||
    'Bộ phận Hành chính – Nhân sự' || chr(13) || chr(10) ||
    '{{companyName}}' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Hy vọng sẽ có cơ hội hợp tác trong tương lai!' || chr(13) || chr(10) ||
    'Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  variables = '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_AFTER_INTERVIEW';

-- 2. Update Template: Cảm ơn thực tập sinh (match JOB_OFFER format)
UPDATE email_templates
SET
  template_name = 'Thông báo kết quả ứng tuyển thực tập sinh',
  subject_template = 'THÔNG BÁO KẾT QUẢ THỰC TẬP - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  body_template =
    'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN THỰC TẬP' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'CÔNG TY TNHH KIÊN THÀNH TÍN' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Thân gửi: {{candidateTitle}} {{candidateName}},' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Bộ phận Hành chính – Nhân sự thay mặt CÔNG TY TNHH KIÊN THÀNH TÍN chân thành cảm ơn {{candidateTitle}} đã dành thời gian và nỗ lực để ứng tuyển vào chương trình thực tập cho vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '>>> {{position}} <<<' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Chúng tôi rất trân trọng sự nhiệt huyết và yêu thích công việc mà {{candidateTitle}} đã thể hiện trong hồ sơ ứng tuyển.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'KẾT QUẢ TUYỂN CHỌN:' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng {{candidateTitle}} và những nỗ lực mà {{candidateTitle}} đã bỏ ra.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'LỜI KHUYẾN KHÍCH:' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '{{companyName}} chúc {{candidateTitle}} sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'KÍNH CHÚC {{candidateTitle}} MỌI ĐIỀU TỐT ĐẸP TRONG TƯƠNG LAI!' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '{{hrManagerName}}, {{hrManagerTitle}}' || chr(13) || chr(10) ||
    'Bộ phận Hành chính – Nhân sự' || chr(13) || chr(10) ||
    '{{companyName}}' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Chúc bạn sớm tìm được môi trường thực tập phù hợp!' || chr(13) || chr(10) ||
    'Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  variables = '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_INTERN_APPLICANT';

-- 3. Update Template: Cảm ơn ứng tuyển chung (match JOB_OFFER format)
UPDATE email_templates
SET
  template_name = 'Thông báo kết quả ứng tuyển - Chung',
  subject_template = 'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  body_template =
    'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'CÔNG TY TNHH KIÊN THÀNH TÍN' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Kính gửi: {{candidateTitle}} {{candidateName}},' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Bộ phận Hành chính – Nhân sự thay mặt {{companyName}} xin chân thành cảm ơn {{candidateTitle}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '>>> {{position}} <<<' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Chúng tôi đã xem xét kỹ lưỡng hồ sơ và thật sự trân trọng kinh nghiệm cũng như năng lực của {{candidateTitle}}.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'KẾT QUẢ XEM XÉT:' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Do đặc thù vị trí hiện tại và yêu cầu cụ thể của công việc, rất tiếc công ty chưa thể hợp tác cùng {{candidateTitle}} ở thời điểm này.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Hồ sơ của {{candidateTitle}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'CAM KẾT CỦA CHÚNG TÔI:' || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateTitle}} tại {{companyName}} trong thời gian tới.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Một lần nữa, cảm ơn {{candidateTitle}} đã quan tâm đến công ty.' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'KÍNH CHÚC {{candidateTitle}} LUÔN THÀNH CÔNG VÀ ĐẠT ĐƯỢC NHIỀU CƠ HỘI TỐT TRONG SỰ NGHIỆP!' || chr(13) || chr(10) || chr(13) || chr(10) ||
    'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '{{hrManagerName}}, {{hrManagerTitle}}' || chr(13) || chr(10) ||
    'Bộ phận Hành chính – Nhân sự' || chr(13) || chr(10) ||
    '{{companyName}}' || chr(13) || chr(10) || chr(13) || chr(10) ||
    '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
    'Hy vọng sẽ có cơ hội hợp tác trong tương lai!' || chr(13) || chr(10) ||
    'Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  variables = '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_APPLICATION';

-- Verify updates
SELECT
  template_code,
  template_name,
  subject_template,
  is_active,
  updated_at
FROM email_templates
WHERE template_code IN (
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'TEMPLATE_THANKS_APPLICATION'
)
ORDER BY template_name;