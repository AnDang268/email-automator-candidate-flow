-- Kiểm tra email templates có sẵn
SELECT '=== EMAIL TEMPLATES IN DATABASE ===' as section;
SELECT
    id,
    template_name,
    code,
    subject_template,
    is_active,
    created_at
FROM email_templates
WHERE is_active = true
ORDER BY code;

-- Kiểm tra template cụ thể cho JOB_OFFER
SELECT '=== TEMPLATE_JOB_OFFER CHECK ===' as section;
SELECT *
FROM email_templates
WHERE code = 'TEMPLATE_JOB_OFFER'
   OR code LIKE '%JOB_OFFER%'
   OR code LIKE '%ACCEPT%'
   OR template_name LIKE '%offer%'
   OR template_name LIKE '%accept%'
   OR template_name LIKE '%chấp nhận%'
   OR template_name LIKE '%mời nhận việc%';

-- Kiểm tra application status và template
SELECT '=== APPLICATION STATUS & TEMPLATE ===' as section;
SELECT
    c.full_name,
    a.status,
    a.email_template,
    a.email_sent,
    a.notes
FROM applications a
JOIN candidates c ON a.candidate_id = c.id
WHERE a.status = 'ACCEPT'
ORDER BY a.updated_at DESC
LIMIT 5;

-- Kiểm tra email logs gần đây
SELECT '=== RECENT EMAIL LOGS ===' as section;
SELECT
    recipient_email,
    subject,
    template_used,
    status,
    sent_at,
    error_message
FROM email_logs
WHERE template_used LIKE '%OFFER%'
   OR template_used LIKE '%ACCEPT%'
   OR subject LIKE '%chúc mừng%'
   OR subject LIKE '%mời%'
ORDER BY sent_at DESC
LIMIT 5;