-- DIAGNOSTIC SCRIPT FOR EMAIL AUTOMATION SYSTEM
-- Kiểm tra toàn bộ hệ thống email automation để tìm nguyên nhân không gửi được email

-- 1. Kiểm tra trigger có tồn tại và được attach không
SELECT 
    'Trigger Status' as check_type,
    t.tgname as trigger_name,
    c.relname as table_name,
    CASE WHEN t.tgenabled = 'O' THEN 'ENABLED' ELSE 'DISABLED' END as status
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
WHERE t.tgname LIKE '%email%'
   OR t.tgname LIKE '%auto%'
ORDER BY c.relname, t.tgname;

-- 2. Kiểm tra function auto_email_trigger có tồn tại không
SELECT 
    'Function Status' as check_type,
    p.proname as function_name,
    pg_get_function_result(p.oid) as return_type,
    'EXISTS' as status
FROM pg_proc p
WHERE p.proname = 'auto_email_trigger';

-- 3. Kiểm tra webhook_queue constraint cho SEND_EMAIL
SELECT 
    'Constraint Status' as check_type,
    conname as constraint_name,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint 
WHERE conname LIKE '%operation%' 
   AND conrelid = 'webhook_queue'::regclass;

-- 4. Kiểm tra số lượng webhook trong queue
SELECT 
    'Webhook Queue Stats' as check_type,
    operation,
    processed,
    COUNT(*) as count,
    MAX(created_at) as latest_created,
    MIN(created_at) as earliest_created
FROM webhook_queue 
WHERE operation = 'SEND_EMAIL'
GROUP BY operation, processed
ORDER BY processed, count DESC;

-- 5. Kiểm tra applications có email_sent = false và status cần email
SELECT 
    'Applications Needing Email' as check_type,
    status,
    email_sent,
    COUNT(*) as count
FROM applications 
WHERE status IN ('INTERVIEW', 'ACCEPT', 'REJECT')
GROUP BY status, email_sent
ORDER BY status, email_sent;

-- 6. Kiểm tra webhook queue cụ thể cho SEND_EMAIL
SELECT 
    'Recent SEND_EMAIL Webhooks' as check_type,
    id,
    created_at,
    processed,
    attempts,
    max_attempts,
    payload->>'application_id' as application_id,
    payload->>'candidate_email' as candidate_email,
    payload->>'template_code' as template_code,
    payload->>'status' as target_status,
    error_message
FROM webhook_queue 
WHERE operation = 'SEND_EMAIL'
ORDER BY created_at DESC
LIMIT 10;

-- 7. Kiểm tra view monitoring
SELECT 
    'Email Queue Monitoring' as check_type,
    email_status,
    COUNT(*) as count
FROM v_email_queue_status
GROUP BY email_status
ORDER BY count DESC;

-- 8. Kiểm tra applications với thông tin candidate để test
SELECT 
    'Test Applications' as check_type,
    a.id as application_id,
    a.status,
    a.email_sent,
    a.position,
    c.email as candidate_email,
    c.full_name as candidate_name,
    a.updated_at,
    CASE 
        WHEN c.email IS NULL OR c.email = '' THEN 'NO_EMAIL'
        WHEN a.status NOT IN ('INTERVIEW', 'ACCEPT', 'REJECT') THEN 'NO_EMAIL_NEEDED'
        WHEN a.email_sent = true THEN 'EMAIL_ALREADY_SENT'
        ELSE 'SHOULD_SEND_EMAIL'
    END as email_should_status
FROM applications a
JOIN candidates c ON a.candidate_id = c.id
ORDER BY a.updated_at DESC
LIMIT 10;

-- 9. Kiểm tra edge function logs (nếu có bảng logs)
SELECT 
    'Edge Function Status' as check_type,
    'Check Supabase Dashboard' as message,
    'Go to Functions > process-email-automation > Logs' as instruction;

-- 10. Kiểm tra N8N webhook config
SELECT 
    'N8N Configuration' as check_type,
    'N8N Webhook URL' as config_name,
    'https://n8n.kienthanhtin.com/webhook/hr-automation' as value;

-- 11. Test function manual email trigger
SELECT 
    'Manual Email Test' as check_type,
    'Use this to test:' as instruction,
    'SELECT trigger_manual_email(application_id)' as command;

-- 12. Kiểm tra permissions
SELECT 
    'Database Permissions' as check_type,
    schemaname,
    tablename,
    hasinsert,
    hasupdate,
    hasselect
FROM pg_tables t
LEFT JOIN information_schema.table_privileges p ON t.tablename = p.table_name
WHERE t.tablename IN ('webhook_queue', 'applications', 'candidates')
   AND p.grantee = 'authenticated'
LIMIT 20;