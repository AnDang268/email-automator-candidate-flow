-- REMOVE CONTACT INFO FROM ALL TEMPLATES
-- Date: 2025-09-18
-- Purpose: Remove "Liên hệ:" section from end of all email templates per updated rules

-- 1. Remove contact info from all candidate templates
UPDATE email_templates SET
    body_template = REGEXP_REPLACE(
        body_template,
        '\n\nLiên hệ:\nEmail:[^\n]*\| Điện thoại:[^\n]*\| Website:[^\n]*$',
        '',
        'g'
    ),
    body_template = REGEXP_REPLACE(
        body_template,
        '\r\n\r\nLiên hệ:\r\nEmail:[^\r]*\| Điện thoại:[^\r]*\| Website:[^\r]*$',
        '',
        'g'
    ),
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
) AND body_template LIKE '%Liên hệ:%';

-- 2. More aggressive removal for various formats
UPDATE email_templates SET
    body_template = REPLACE(body_template, 'Liên hệ:', ''),
    body_template = REPLACE(body_template, 'Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com', ''),
    body_template = TRIM(TRAILING '\r\n' FROM body_template),
    body_template = TRIM(TRAILING '\n' FROM body_template),
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);

-- 3. Clean up any remaining trailing whitespace/empty lines
UPDATE email_templates SET
    body_template = TRIM(body_template),
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);

-- 4. Ensure all templates end correctly after company name
UPDATE email_templates SET
    body_template = CASE
        WHEN body_template NOT LIKE '%CÔNG TY TNHH KIÊN THÀNH TÍN'
        THEN CONCAT(TRIM(body_template),
                   CASE
                     WHEN body_template LIKE '%Trân trọng,%' THEN ''
                     ELSE E'\n\nTrân trọng,\n\nPhòng Nhân sự\nBộ phận Hành chính – Nhân sự\nCÔNG TY TNHH KIÊN THÀNH TÍN'
                   END)
        ELSE body_template
    END,
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);

-- 5. Final standardization - ensure consistent ending format
UPDATE email_templates SET
    body_template = CASE
        WHEN body_template LIKE '%CÔNG TY TNHH KIÊN THÀNH TÍN%'
        THEN REGEXP_REPLACE(body_template, '(CÔNG TY TNHH KIÊN THÀNH TÍN).*$', '\\1', 'g')
        ELSE body_template
    END,
    updated_at = NOW()
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);

-- 6. Verification query
SELECT
    template_code,
    template_name,
    RIGHT(body_template, 100) as template_ending,
    CASE
        WHEN body_template LIKE '%Liên hệ:%' THEN '❌ STILL_HAS_CONTACT'
        WHEN body_template LIKE '%CÔNG TY TNHH KIÊN THÀNH TÍN' THEN '✅ CLEAN_ENDING'
        ELSE '❓ CHECK_MANUALLY'
    END as status,
    LENGTH(body_template) as template_length,
    updated_at
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
)
ORDER BY template_code;

-- 7. Summary
SELECT
    'CONTACT_INFO_REMOVED' as status,
    COUNT(*) as total_templates,
    COUNT(CASE WHEN body_template NOT LIKE '%Liên hệ:%' THEN 1 END) as clean_templates,
    COUNT(CASE WHEN body_template LIKE '%CÔNG TY TNHH KIÊN THÀNH TÍN' THEN 1 END) as proper_ending
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_INTERVIEW_INVITATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_WELCOME',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION'
);