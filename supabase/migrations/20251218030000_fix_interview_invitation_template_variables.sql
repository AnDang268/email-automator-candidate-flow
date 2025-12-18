-- Fix TEMPLATE_INTERVIEW_INVITATION: Add candidateTitle and update body to match code expectations
-- This migration ensures the template works with current code that populates variables

UPDATE public.email_templates
SET
  body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

Cảm ơn bạn đã quan tâm đến vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN.

Chúng tôi rất vui được mời bạn tham gia phỏng vấn {{interviewRound}}.

📅 THÔNG TIN LỊCH PHỎNG VẪN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Ngày giờ: {{interviewDate}} lúc {{interviewTime}}
- Địa điểm: {{interviewLocation}}
- Thời lượng: {{duration}} phút
- Người phỏng vấn: {{interviewerName}}
{{meetingLink}}

Vui lòng xác nhận tham dự hoặc liên hệ nếu cần đổi lịch:
- {{hrContactPerson}}
- 📞 {{hrContactPhone}}
- 📧 {{hrContactEmail}}

Chúng tôi rất mong được gặp bạn!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}',
  variables = '["candidateName", "candidateTitle", "position", "interviewRound", "interviewDate", "interviewTime", "interviewLocation", "interviewerName", "duration", "meetingLink", "hrContactPerson", "hrContactPhone", "hrContactEmail", "companyName"]'::jsonb
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- Verify update
SELECT
  template_code,
  subject_template,
  LENGTH(body_template) as body_length,
  array_length(array(SELECT jsonb_array_elements_text(variables)), 1) as variable_count
FROM public.email_templates
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';
