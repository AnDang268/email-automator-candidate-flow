-- Thêm các template email mới cho ứng viên
-- Templates: Cảm ơn sau PV, Cảm ơn thực tập sinh, Cảm ơn ứng tuyển

-- 1. Template cảm ơn sau phỏng vấn (từ chối lịch sự)
INSERT INTO email_templates (
  template_code,
  name,
  subject_template,
  body_template,
  category,
  is_active,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'Cảm ơn sau phỏng vấn - Từ chối lịch sự',
  'Cảm ơn {{candidateName}} đã tham gia phỏng vấn tại {{companyName}}',
  'Thân gửi: {{candidateTitle}} {{candidateName}},

{{companyName}} xin gửi lời cảm ơn chân thành đến {{candidateTitle}} vì đã dành thời gian trao đổi và chia sẻ thông tin cùng chúng tôi trong thời gian vừa qua.

Chúng tôi đánh giá cao những kinh nghiệm và góc nhìn mà {{candidateTitle}} đã chia sẻ. Tuy nhiên, sau khi cân nhắc các nhu cầu và điều kiện hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể triển khai hợp tác cùng {{candidateTitle}}.

Hy vọng sẽ có cơ hội phù hợp hơn trong tương lai để được đồng hành cùng {{candidateTitle}}.

Chúc {{candidateTitle}} nhiều sức khỏe và luôn đạt được thành công trong công việc cũng như các dự định sắp tới.

Trân trọng,
{{contactPerson}}
{{companyName}}
📧 {{companyEmail}} | 📲 {{contactPhone}}',
  'candidate_communication',
  true,
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  name = EXCLUDED.name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  updated_at = NOW();

-- 2. Template cảm ơn thực tập sinh
INSERT INTO email_templates (
  template_code,
  name,
  subject_template,
  body_template,
  category,
  is_active,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'Cảm ơn ứng viên thực tập',
  'Cảm ơn {{candidateName}} đã ứng tuyển vị trí thực tập tại {{companyName}}',
  'Thân gửi bạn {{candidateName}},

Cảm ơn các bạn đã dành thời gian và nỗ lực để ứng tuyển vào vị trí {{position}} tại công ty. Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng tất cả các bạn vì sự nhiệt huyết và yêu thích công việc mà các bạn đã thể hiện.

Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá cho bản thân. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá, giúp bạn trưởng thành hơn.

{{companyName}} chúc các bạn sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.

Cảm ơn các bạn một lần nữa và chúc các bạn mọi điều tốt đẹp trong tương lai!

Trân trọng,
{{contactPerson}}
{{companyName}}
📧 {{companyEmail}} | 📲 {{contactPhone}}',
  'candidate_communication',
  true,
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  name = EXCLUDED.name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  updated_at = NOW();

-- 3. Template cảm ơn ứng tuyển (template tổng quát)
INSERT INTO email_templates (
  template_code,
  name,
  subject_template,
  body_template,
  category,
  is_active,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_THANKS_APPLICATION',
  'Cảm ơn ứng tuyển - Chung',
  'Cảm ơn {{candidateName}} đã ứng tuyển vào {{companyName}}',
  'Chào {{candidateName}},

{{companyName}} xin chân thành cảm ơn bạn đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí: {{position}}.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của bạn. Do đặc thù vị trí hiện tại, công ty chưa hợp tác cùng bạn. Hồ sơ của bạn sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng bạn tại {{companyName}} trong thời gian tới.

Một lần nữa, cảm ơn bạn đã quan tâm đến công ty.

Chúc bạn luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp.

Trân trọng,
{{contactPerson}}
{{companyName}}
📧 {{companyEmail}} | 📲 {{contactPhone}}',
  'candidate_communication',
  true,
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  name = EXCLUDED.name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  updated_at = NOW();

-- Kiểm tra kết quả
SELECT
  template_code,
  name,
  category,
  is_active,
  created_at
FROM email_templates
WHERE template_code IN (
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'TEMPLATE_THANKS_APPLICATION'
)
ORDER BY template_code;