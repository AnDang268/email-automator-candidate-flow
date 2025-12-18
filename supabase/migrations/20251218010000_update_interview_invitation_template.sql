-- Update TEMPLATE_INTERVIEW_INVITATION with complete variables and proper signature
-- This fixes missing position, interviewRound, and company logo signature

UPDATE public.email_templates
SET
  subject_template = 'Thư mời phỏng vấn - {{position}} - CÔNG TY TNHH KIÊN THÀNH TÍN',
  body_template = 'Kính gửi: {{candidateTitle}} {{candidateName}},

Cảm ơn bạn đã quan tâm đến vị trí {{position}} tại CÔNG TY TNHH KIÊN THÀNH TÍN.

Chúng tôi rất vui được mời bạn tham gia phỏng vấn {{interviewRound}}.

📅 THÔNG TIN LỊCH PHỎNG VẤN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Ngày giờ: lúc {{interviewTime}}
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

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CÔNG TY TNHH KIÊN THÀNH TÍN
🏢 Địa chỉ: 66 An Dương Vương, Phường An Lạc, Quận Bình Tân, TP.HCM
📞 Hotline: 0919 534 349
📧 Email: nhansu@kienthanhtin.com
🌐 Website: kienthanhtin.com
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  variables = '["candidateName", "candidateTitle", "position", "interviewRound", "interviewDate", "interviewTime", "interviewLocation", "interviewerName", "duration", "meetingLink", "hrContactPerson", "hrContactPhone", "hrContactEmail", "companyName"]'::jsonb
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- Add comment
COMMENT ON COLUMN public.email_templates.variables IS 'JSONB array of variable names used in template. Updated to include: candidateTitle, interviewRound, duration, meetingLink, hrContactPerson, hrContactPhone, hrContactEmail';

-- Verify update
SELECT
  template_code,
  subject_template,
  LEFT(body_template, 200) as body_preview,
  variables
FROM public.email_templates
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';
