-- Migration: Add Survey Response Email Template and Update Company Logo
-- Date: 2026-07-18

-- 1. Insert default email template for surveys
INSERT INTO public.email_templates (
    template_code, 
    template_name, 
    subject_template, 
    body_template, 
    category, 
    is_active
) VALUES (
    'TEMPLATE_SURVEY_RESPONSE',
    'Khảo sát - Xác nhận hoàn thành',
    'Cảm ơn bạn đã hoàn thành khảo sát: {{survey_title}}',
    'Xin chào {{respondent_name}},\n\nCảm ơn bạn đã dành thời gian hoàn thành phiếu khảo sát "{{survey_title}}".\n\nÝ kiến đóng góp của bạn đã được ghi nhận vào hệ thống và là nguồn thông tin quý giá giúp chúng tôi cải tiến chất lượng công việc.\n\nTrân trọng,\nBan Nhân sự.',
    'survey',
    true
)
ON CONFLICT (template_code) DO UPDATE 
SET 
    template_name = EXCLUDED.template_name,
    subject_template = EXCLUDED.subject_template,
    body_template = EXCLUDED.body_template,
    category = EXCLUDED.category,
    is_active = EXCLUDED.is_active;

-- 2. Update company logo in company_info table to the new URL
UPDATE public.company_info 
SET company_logo_url = 'https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png'
WHERE id = 'company-default-001' OR is_active = true;
