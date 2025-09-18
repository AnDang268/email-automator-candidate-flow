-- Thêm các template email mới cho ứng viên
-- Templates: Cảm ơn sau PV, Cảm ơn thực tập sinh, Cảm ơn ứng tuyển

-- 1. Template cảm ơn sau phỏng vấn (từ chối lịch sự)
INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template,
  variables,
  category,
  is_active,
  created_by,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'Cảm ơn sau phỏng vấn - Từ chối lịch sự',
  'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả trao đổi tại {{companyName}}',
  'THÔNG BÁO KẾT QUẢ PHỎNG VẤN\r\n════════════════════════════════════════════════════════════════════════════════\r\nCÔNG TY TNHH KIÊN THÀNH TÍN\r\n\r\nKính gửi {{candidateTitle}} {{candidateName}},\r\n\r\nCÔNG TY TNHH KIÊN THÀNH TÍN chân thành cảm ơn {{candidateTitle}} đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.\r\n\r\nChúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của {{candidateTitle}} trong buổi phỏng vấn về vị trí:\r\n\r\n>>> {{position}} <<<\r\n\r\nSau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateTitle}}.\r\n\r\nRất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateTitle}} trong tương lai.\r\nKÍNH CHÚC {{candidateTitle}} LUÔN MẠNH KHỎE VÀ THÀNH CÔNG TRÊN CON ĐƯỜNG SỰ NGHIỆP!\r\n\r\nTrân trọng,\r\n\r\n{{hrManagerName}}, {{hrManagerTitle}}\r\nBộ phận Hành chính – Nhân sự\r\n{{companyName}}\r\n\r\n════════════════════════════════════════════════════════════════════════════════\r\nEmail: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  'candidate_communication',
  true,
  'HR_System',
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  updated_at = NOW();

-- 2. Template cảm ơn thực tập sinh
INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template,
  variables,
  category,
  is_active,
  created_by,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'Cảm ơn ứng viên thực tập sinh',
  'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển thực tập tại {{companyName}}',
  'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN THỰC TẬP\r\n════════════════════════════════════════════════════════════════════════════════\r\nCÔNG TY TNHH KIÊN THÀNH TÍN\r\n\r\nThân gửi {{candidateTitle}} {{candidateName}},\r\n\r\nCÔNG TY TNHH KIÊN THÀNH TÍN xin chân thành cảm ơn {{candidateTitle}} đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho:\r\n\r\n>>> {{position}} <<<\r\n\r\nMặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng {{candidateTitle}} vì sự nhiệt huyết và yêu thích công việc mà {{candidateTitle}} đã thể hiện.\r\n\r\nDù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.\r\n\r\n{{companyName}} chúc {{candidateTitle}} sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.\r\n\r\nKÍNH CHÚC {{candidateTitle}} MỌI ĐIỀU TỐT ĐẸP TRONG TƯƠNG LAI!\r\n\r\nTrân trọng,\r\n\r\n{{hrManagerName}}, {{hrManagerTitle}}\r\nBộ phận Hành chính – Nhân sự\r\n{{companyName}}\r\n\r\n════════════════════════════════════════════════════════════════════════════════\r\nEmail: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  'candidate_communication',
  true,
  'HR_System',
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  updated_at = NOW();

-- 3. Template cảm ơn ứng tuyển (template tổng quát)
INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template,
  variables,
  category,
  is_active,
  created_by,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_THANKS_APPLICATION',
  'Cảm ơn ứng tuyển - Chung',
  'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển tại {{companyName}}',
  'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN\r\n════════════════════════════════════════════════════════════════════════════════\r\nCÔNG TY TNHH KIÊN THÀNH TÍN\r\n\r\nKính gửi {{candidateTitle}} {{candidateName}},\r\n\r\n{{companyName}} xin chân thành cảm ơn {{candidateTitle}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí:\r\n\r\n>>> {{position}} <<<\r\n\r\nSau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của {{candidateTitle}}. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng {{candidateTitle}} ở thời điểm này.\r\n\r\nHồ sơ của {{candidateTitle}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.\r\n\r\nChúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateTitle}} tại {{companyName}} trong thời gian tới.\r\n\r\nKÍNH CHÚC {{candidateTitle}} LUÔN THÀNH CÔNG VÀ ĐẠT ĐƯỢC NHIỀU CƠ HỘI TỐT TRONG SỰ NGHIỆP!\r\n\r\nTrân trọng,\r\n\r\n{{hrManagerName}}, {{hrManagerTitle}}\r\nBộ phận Hành chính – Nhân sự\r\n{{companyName}}\r\n\r\n════════════════════════════════════════════════════════════════════════════════\r\nEmail: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}',
  '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  'candidate_communication',
  true,
  'HR_System',
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  updated_at = NOW();