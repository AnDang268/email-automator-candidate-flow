-- Update Email Templates - Replace all "Anh/Chị" with {{candidateTitle}}
-- Generated from export data
-- =====================================================

-- 1. TEMPLATE_WELCOME
UPDATE public.email_templates
SET body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

Thay mặt toàn thể cán bộ nhân viên {{companyName}}, chúng tôi xin chào mừng {{candidateName}} chính thức trở thành thành viên của đại gia đình {{companyName}}!

Chúng tôi tin tưởng rằng với kinh nghiệm và năng lực của mình, {{candidateName}} sẽ đóng góp tích cực vào sự phát triển chung của công ty và đạt được nhiều thành công trong công việc.

Chi tiết công việc:
Ngày bắt đầu làm việc: {{startDate}}
Vị trí: {{position}}
Phòng ban: {{department}}
Người quản lý trực tiếp: {{manager}}

Trong những ngày đầu tiên, đội ngũ nhân sự và các đồng nghiệp sẽ hỗ trợ {{candidateName}} làm quen với môi trường làm việc, quy trình và văn hóa công ty.

Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ gì, {{candidateName}} vui lòng liên hệ trực tiếp với Phòng Hành chính - Nhân sự.

Chúc {{candidateName}} có những trải nghiệm làm việc thú vị và đạt được nhiều thành công tại {{companyName}}!

Trân trọng,

Phòng Hành chính - Nhân sự
{{companyName}}'
WHERE template_code = 'TEMPLATE_WELCOME';

-- 2. TEMPLATE_POLITE_REJECTION
UPDATE public.email_templates
SET body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng cảm ơn {{candidateName}} đã quan tâm và ứng tuyển vị trí {{position}} tại {{companyName}}.

Thông qua quá trình xem xét hồ sơ và phỏng vấn, Công ty rất tiếc thông báo rằng chúng tôi không thể tiếp tục với đơn ứng tuyển của {{candidateName}} cho vị trí này.

Chúng tôi đánh giá cao sự quan tâm và thời gian {{candidateName}} đã dành cho quá trình ứng tuyển. Hồ sơ của {{candidateName}} sẽ được lưu trong hệ thống để tham khảo cho các cơ hội tương lai phù hợp.

Chúng tôi chúc {{candidateName}} sức khỏe và thành công trong sự nghiệp.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự'
WHERE template_code = 'TEMPLATE_POLITE_REJECTION';

-- 3. TEMPLATE_THANKS_AFTER_INTERVIEW
UPDATE public.email_templates
SET body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

{{companyName}} chân thành cảm ơn {{candidateName}} đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.

Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của {{candidateName}} trong buổi phỏng vấn về vị trí {{position}}.

Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateName}}.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateName}} trong tương lai.

Kính chúc {{candidateName}} luôn mạnh khỏe và thành công trên con đường sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự'
WHERE template_code = 'TEMPLATE_THANKS_AFTER_INTERVIEW';

-- 4. TEMPLATE_THANKS_INTERN_APPLICANT
UPDATE public.email_templates
SET body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

{{companyName}} xin chân thành cảm ơn {{candidateName}} đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho {{position}}.

Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng {{candidateName}} vì sự nhiệt huyết và yêu thích công việc mà {{candidateName}} đã thể hiện.

Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.

{{companyName}} chúc {{candidateName}} sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.

Kính chúc {{candidateName}} mọi điều tốt đẹp trong tương lai!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự'
WHERE template_code = 'TEMPLATE_THANKS_INTERN_APPLICANT';

-- 5. TEMPLATE_THANKS_APPLICATION
UPDATE public.email_templates
SET body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

{{companyName}} xin chân thành cảm ơn {{candidateName}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí {{position}}.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của {{candidateName}}. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng {{candidateName}} ở thời điểm này.

Hồ sơ của {{candidateName}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateName}} tại {{companyName}} trong thời gian tới.

Kính chúc {{candidateName}} luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự'
WHERE template_code = 'TEMPLATE_THANKS_APPLICATION';

-- 6. TEMPLATE_JOB_OFFER (3 chỗ cần sửa)
UPDATE public.email_templates
SET body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự {{companyName}} trân trọng gửi lời "Chúc mừng" đến {{candidateName}} đã được Ban Phỏng vấn đánh giá cao về kỹ năng, chuyên môn và sự phù hợp với vị trí {{position}}.

Thông qua thư mời này, Công ty kính mời {{candidateName}} gia nhập đội ngũ nhân sự {{companyName}}, cùng đồng hành và phát triển trong chặng đường sắp tới.

Chi tiết nhận việc:
Thời gian nhận việc: {{startDate}}
Địa điểm: {{interviewLocation}}
Người liên hệ khi nhận việc: {{contactPerson}} – {{contactPhone}}

Hồ sơ cần bổ sung khi nhận việc:

   • 01 Đơn xin việc (bản chính)
   • 01 Sơ yếu lý lịch có xác nhận của địa phương
   • 01 Bản sao CCCD (sao y công chứng)
   • 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
   • 01 Bản sao bằng cấp/chứng chỉ liên quan
   • 01 Ảnh thẻ 3x4 (file hoặc bản in)
   • Tài khoản ngân hàng Sacombank - cty chuyển lương qua ngân hàng này

Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, {{candidateTitle}} vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.

Chúng tôi rất mong được chào đón {{candidateName}} chính thức trở thành thành viên của {{companyName}}!
Chúc {{candidateTitle}} thật nhiều sức khỏe trong hành trình mới.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự'
WHERE template_code = 'TEMPLATE_JOB_OFFER';

-- Add candidateTitle to variables JSONB array if not already present
UPDATE public.email_templates
SET variables = CASE
  WHEN variables IS NULL THEN '["candidateTitle"]'::jsonb
  WHEN variables::text NOT LIKE '%"candidateTitle"%' THEN
    variables || '"candidateTitle"'::jsonb
  ELSE variables
END
WHERE template_code IN (
  'TEMPLATE_INTERVIEW_INVITATION',
  'TEMPLATE_JOB_OFFER',
  'TEMPLATE_POLITE_REJECTION',
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'TEMPLATE_THANKS_APPLICATION',
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'TEMPLATE_WELCOME'
);

-- Verify changes
SELECT
  template_code,
  CASE
    WHEN body_template LIKE '%Anh/Chị%' THEN '❌ Còn Anh/Chị'
    WHEN body_template LIKE '%{{candidateTitle}}%' THEN '✅ Đã update'
    ELSE '⚠️ Không có'
  END as status,
  (body_template LIKE '%{{candidateTitle}}%')::int as has_title_variable
FROM public.email_templates
WHERE template_code IN (
  'TEMPLATE_INTERVIEW_INVITATION',
  'TEMPLATE_JOB_OFFER',
  'TEMPLATE_POLITE_REJECTION',
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'TEMPLATE_THANKS_APPLICATION',
  'TEMPLATE_THANKS_INTERN_APPLICANT',
  'TEMPLATE_WELCOME'
)
ORDER BY template_code;
