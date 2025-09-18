-- 🚀 QUICK FIX: Add templates directly in Supabase SQL Editor
-- Copy và chạy trong Supabase Dashboard > SQL Editor

-- First, check current templates
SELECT template_code, template_name, is_active FROM email_templates ORDER BY template_name;

-- Add Template 1: Cảm ơn sau phỏng vấn
INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template,
  variables,
  is_active
) VALUES (
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'Cảm ơn sau phỏng vấn - Từ chối lịch sự',
  'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả trao đổi tại {{companyName}}',
  'THÔNG BÁO KẾT QUẢ PHỎNG VẤN' || chr(13) || chr(10) ||
  '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
  'CÔNG TY TNHH KIÊN THÀNH TÍN' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Kính gửi {{candidateTitle}} {{candidateName}},' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'CÔNG TY TNHH KIÊN THÀNH TÍN chân thành cảm ơn {{candidateTitle}} đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của {{candidateTitle}} trong buổi phỏng vấn về vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '>>> {{position}} <<<' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateTitle}}.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateTitle}} trong tương lai.' || chr(13) || chr(10) ||
  'KÍNH CHÚC {{candidateTitle}} LUÔN MẠNH KHỎE VÀ THÀNH CÔNG TRÊN CON ĐƯỜNG SỰ NGHIỆP!' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '{{hrManagerName}}, {{hrManagerTitle}}' || chr(13) || chr(10) ||
  'Bộ phận Hành chính – Nhân sự' || chr(13) || chr(10) ||
  '{{companyName}}' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
  'Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  true
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  is_active = EXCLUDED.is_active;

-- Add Template 2: Cảm ơn thực tập sinh
INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template,
  variables,
  is_active
) VALUES (
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'Cảm ơn ứng viên thực tập sinh',
  'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển thực tập tại {{companyName}}',
  'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN THỰC TẬP' || chr(13) || chr(10) ||
  '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
  'CÔNG TY TNHH KIÊN THÀNH TÍN' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Thân gửi {{candidateTitle}} {{candidateName}},' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'CÔNG TY TNHH KIÊN THÀNH TÍN xin chân thành cảm ơn {{candidateTitle}} đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho:' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '>>> {{position}} <<<' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng {{candidateTitle}} vì sự nhiệt huyết và yêu thích công việc mà {{candidateTitle}} đã thể hiện.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '{{companyName}} chúc {{candidateTitle}} sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'KÍNH CHÚC {{candidateTitle}} MỌI ĐIỀU TỐT ĐẸP TRONG TƯƠNG LAI!' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '{{hrManagerName}}, {{hrManagerTitle}}' || chr(13) || chr(10) ||
  'Bộ phận Hành chính – Nhân sự' || chr(13) || chr(10) ||
  '{{companyName}}' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
  'Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  true
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  is_active = EXCLUDED.is_active;

-- Add Template 3: Cảm ơn ứng tuyển chung
INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template,
  variables,
  is_active
) VALUES (
  'TEMPLATE_THANKS_APPLICATION',
  'Cảm ơn ứng tuyển - Chung',
  'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển tại {{companyName}}',
  'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN' || chr(13) || chr(10) ||
  '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
  'CÔNG TY TNHH KIÊN THÀNH TÍN' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Kính gửi {{candidateTitle}} {{candidateName}},' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '{{companyName}} xin chân thành cảm ơn {{candidateTitle}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí:' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '>>> {{position}} <<<' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của {{candidateTitle}}. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng {{candidateTitle}} ở thời điểm này.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Hồ sơ của {{candidateTitle}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateTitle}} tại {{companyName}} trong thời gian tới.' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'KÍNH CHÚC {{candidateTitle}} LUÔN THÀNH CÔNG VÀ ĐẠT ĐƯỢC NHIỀU CƠ HỘI TỐT TRONG SỰ NGHIỆP!' || chr(13) || chr(10) || chr(13) || chr(10) ||
  'Trân trọng,' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '{{hrManagerName}}, {{hrManagerTitle}}' || chr(13) || chr(10) ||
  'Bộ phận Hành chính – Nhân sự' || chr(13) || chr(10) ||
  '{{companyName}}' || chr(13) || chr(10) || chr(13) || chr(10) ||
  '════════════════════════════════════════════════════════════════════════════════' || chr(13) || chr(10) ||
  'Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  true
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  is_active = EXCLUDED.is_active;

-- Verify all templates were added
SELECT
  template_code,
  template_name,
  is_active,
  created_at
FROM email_templates
ORDER BY template_name;

-- Count total active templates
SELECT COUNT(*) as total_active_templates
FROM email_templates
WHERE is_active = true;