-- Quick check if everything is set up correctly

-- 1. Check if email_automation.scheduled permissions exist
SELECT
    'Step 1: Check permissions exist' as step,
    COUNT(*) as count,
    CASE
        WHEN COUNT(*) >= 5 THEN '✅ OK'
        ELSE '❌ FAILED - Run migration first!'
    END as status
FROM permissions
WHERE path LIKE 'email_automation.scheduled%';

-- 2. Check if super_admin has these permissions
SELECT
    'Step 2: Check super_admin grants' as step,
    COUNT(*) as count,
    CASE
        WHEN COUNT(*) >= 5 THEN '✅ OK'
        ELSE '❌ FAILED - Permissions not granted to super_admin!'
    END as status
FROM role_permissions rp
JOIN roles r ON rp.role_id = r.id
JOIN permissions p ON rp.permission_id = p.id
WHERE r.code = 'super_admin'
AND p.path LIKE 'email_automation.scheduled%'
AND rp.granted = true;

-- 3. Test RPC function (replace YOUR_USER_ID)
-- SELECT 'Step 3: Test RPC function' as step;
-- SELECT get_user_permissions_relational('YOUR_USER_ID_HERE');

-- 4. Show current user's role (run this if logged in via Supabase SQL Editor)
SELECT
    'Step 4: Your current role' as step,
    role_code,
    email,
    is_active
FROM profiles
WHERE id = auth.uid();
