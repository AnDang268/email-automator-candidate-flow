-- 🎯 FIX VARIABLES ONLY - Keep original content, just fix subject format
-- Run this in Supabase SQL Editor

-- Fix Template 1: Update subject to match JOB_OFFER style
UPDATE email_templates
SET
  subject_template = 'THÔNG BÁO KẾT QUẢ PHỎNG VẤN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_AFTER_INTERVIEW';

-- Fix Template 2: Update subject to match JOB_OFFER style
UPDATE email_templates
SET
  subject_template = 'THÔNG BÁO KẾT QUẢ THỰC TẬP - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_INTERN_APPLICANT';

-- Fix Template 3: Update subject to match JOB_OFFER style
UPDATE email_templates
SET
  subject_template = 'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_APPLICATION';

-- Verify the updates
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
);