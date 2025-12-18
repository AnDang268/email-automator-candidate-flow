-- Update Email Templates to Use Dynamic Gender Title
-- =====================================================
-- This migration updates all HR email templates to use {{candidateTitle}}
-- instead of hardcoded "Anh/Chị", enabling dynamic gender-based salutations
--
-- Changes:
-- - "Anh/Chị {{candidateName}}" → "{{candidateTitle}} {{candidateName}}"
-- - candidateTitle will be dynamically set based on candidate's gender field
--   - male → "Anh"
--   - female → "Chị"
--   - other/null → "Anh/Chị"

-- 1. TEMPLATE_INTERVIEW_INVITATION - Thư mời phỏng vấn
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Kính gửi: Anh/Chị {{candidateName}},',
  'Kính gửi: {{candidateTitle}} {{candidateName}},'
)
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION'
  AND body_template LIKE '%Kính gửi: Anh/Chị {{candidateName}},%';

-- 2. TEMPLATE_JOB_OFFER - Thư mời nhận việc
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Kính gửi: Anh/Chị {{candidateName}},',
  'Kính gửi: {{candidateTitle}} {{candidateName}},'
)
WHERE template_code = 'TEMPLATE_JOB_OFFER'
  AND body_template LIKE '%Kính gửi: Anh/Chị {{candidateName}},%';

-- Also update other occurrences of "Anh/Chị" in this template
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh/Chị vui lòng',
  'Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, {{candidateTitle}} vui lòng'
)
WHERE template_code = 'TEMPLATE_JOB_OFFER'
  AND body_template LIKE '%Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh/Chị vui lòng%';

UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Chúc Anh/Chị thật nhiều sức khỏe trong hành trình mới.',
  'Chúc {{candidateTitle}} thật nhiều sức khỏe trong hành trình mới.'
)
WHERE template_code = 'TEMPLATE_JOB_OFFER'
  AND body_template LIKE '%Chúc Anh/Chị thật nhiều sức khỏe trong hành trình mới.%';

-- 3. TEMPLATE_POLITE_REJECTION - Thư từ chối lịch sự
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Kính gửi: Anh/Chị {{candidateName}},',
  'Kính gửi: {{candidateTitle}} {{candidateName}},'
)
WHERE template_code = 'TEMPLATE_POLITE_REJECTION'
  AND body_template LIKE '%Kính gửi: Anh/Chị {{candidateName}},%';

-- 4. TEMPLATE_THANKS_AFTER_INTERVIEW - Cảm ơn sau phỏng vấn - Từ chối lịch sự
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Kính gửi: Anh/Chị {{candidateName}},',
  'Kính gửi: {{candidateTitle}} {{candidateName}},'
)
WHERE template_code = 'TEMPLATE_THANKS_AFTER_INTERVIEW'
  AND body_template LIKE '%Kính gửi: Anh/Chị {{candidateName}},%';

-- 5. TEMPLATE_THANKS_APPLICATION - Cảm ơn ứng tuyển - Chung
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Kính gửi: Anh/Chị {{candidateName}},',
  'Kính gửi: {{candidateTitle}} {{candidateName}},'
)
WHERE template_code = 'TEMPLATE_THANKS_APPLICATION'
  AND body_template LIKE '%Kính gửi: Anh/Chị {{candidateName}},%';

-- 6. TEMPLATE_THANKS_INTERN_APPLICANT - Cảm ơn ứng viên thực tập sinh
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Kính gửi: Anh/Chị {{candidateName}},',
  'Kính gửi: {{candidateTitle}} {{candidateName}},'
)
WHERE template_code = 'TEMPLATE_THANKS_INTERN_APPLICANT'
  AND body_template LIKE '%Kính gửi: Anh/Chị {{candidateName}},%';

-- 7. TEMPLATE_WELCOME - Chào mừng nhân viên mới
UPDATE public.email_templates
SET body_template = REPLACE(
  body_template,
  'Kính gửi: Anh/Chị {{candidateName}},',
  'Kính gửi: {{candidateTitle}} {{candidateName}},'
)
WHERE template_code = 'TEMPLATE_WELCOME'
  AND body_template LIKE '%Kính gửi: Anh/Chị {{candidateName}},%';

-- Add candidateTitle to template variables if not already present
UPDATE public.email_templates
SET template_variables = CASE
  WHEN template_variables IS NULL THEN ARRAY['candidateTitle']
  WHEN NOT (template_variables @> ARRAY['candidateTitle']) THEN array_append(template_variables, 'candidateTitle')
  ELSE template_variables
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

-- Add comment explaining the candidateTitle variable
COMMENT ON COLUMN public.email_templates.template_variables IS
'Array of variable names used in templates. candidateTitle is dynamically set based on gender: male="Anh", female="Chị", other/null="Anh/Chị"';
