-- =====================================================
-- VERIFY CLEANUP RESULTS
-- =====================================================

-- Check SMTP configs (phải có đủ 7)
SELECT '=== SMTP CONFIGS (Expected: 7) ===' as section;
SELECT key, value, category, is_active
FROM app_config
WHERE key IN ('smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name')
ORDER BY key;

SELECT 'SMTP Count: ' || COUNT(*) as result
FROM app_config
WHERE key IN ('smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name')
AND is_active = true;

-- Check email configs (nên = 0 hoặc rất ít)
SELECT '=== EMAIL CONFIGS (Expected: 0 or minimal) ===' as section;
SELECT key,
       CASE WHEN key LIKE '%password%' THEN '***' ELSE value END as display_value,
       category, is_active
FROM app_config
WHERE key LIKE 'email.%'
AND is_active = true
ORDER BY key;

SELECT 'Email Configs Count: ' || COUNT(*) as result
FROM app_config
WHERE key LIKE 'email.%'
AND is_active = true;

-- Check AI configs (nên không có trùng lặp)
SELECT '=== AI CONFIGS ===' as section;
SELECT key,
       CASE WHEN key LIKE '%api_key%' THEN '***' ELSE value END as display_value,
       category, is_active
FROM app_config
WHERE key LIKE 'ai.%'
AND is_active = true
ORDER BY key;

-- Check for duplicates
SELECT '=== POTENTIAL DUPLICATES ===' as section;
SELECT
    CASE
        WHEN key LIKE 'ai.gemini.%' AND key NOT LIKE 'ai.provider.%' THEN 'Gemini Main'
        WHEN key LIKE 'ai.provider.gemini.%' THEN 'Gemini Provider (should be deleted)'
        WHEN key LIKE 'smtp_%' THEN 'SMTP Main'
        WHEN key LIKE 'email.smtp.%' THEN 'Email SMTP (should be deleted)'
        ELSE 'Other'
    END as config_type,
    key,
    CASE WHEN key LIKE '%password%' OR key LIKE '%api_key%' THEN '***' ELSE value END as display_value
FROM app_config
WHERE (key LIKE 'ai.%' OR key LIKE 'smtp_%' OR key LIKE 'email.%')
AND is_active = true
ORDER BY config_type, key;

-- Summary
SELECT '=== SUMMARY ===' as section;
SELECT
    'Total configs' as metric,
    COUNT(*) as value
FROM app_config WHERE is_active = true
UNION ALL
SELECT
    'SMTP configs',
    COUNT(*)
FROM app_config
WHERE key IN ('smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name')
AND is_active = true
UNION ALL
SELECT
    'Email configs',
    COUNT(*)
FROM app_config
WHERE key LIKE 'email.%'
AND is_active = true
UNION ALL
SELECT
    'AI configs',
    COUNT(*)
FROM app_config
WHERE key LIKE 'ai.%'
AND is_active = true
UNION ALL
SELECT
    'Webhook configs',
    COUNT(*)
FROM app_config
WHERE key LIKE 'webhook.%'
AND is_active = true;

-- Backup check
SELECT '=== BACKUP CHECK ===' as section;
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'app_config_backup_final_cleanup')
        THEN 'Backup table exists ✅'
        ELSE 'Backup table missing ❌'
    END as backup_status;

SELECT COUNT(*) || ' configs backed up' as backup_count
FROM app_config_backup_final_cleanup;