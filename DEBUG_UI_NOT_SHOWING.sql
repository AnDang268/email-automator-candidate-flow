-- ===========================================================================
-- DEBUG: Why UI is not showing granular permissions and Worker tab
-- ===========================================================================

-- 1. Test get_permission_structure() RPC
SELECT jsonb_pretty(get_permission_structure()) as permission_structure;

-- 2. Check if it returns empty or has data
SELECT
    CASE
        WHEN get_permission_structure() = '{}'::jsonb
        THEN '❌ RPC returns EMPTY object'
        ELSE '✅ RPC returns data'
    END as rpc_status,
    jsonb_object_keys(get_permission_structure()) as modules;

-- 3. Count active permissions by module
SELECT
    module,
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE level = 0) as modules,
    COUNT(*) FILTER (WHERE level = 1) as pages,
    COUNT(*) FILTER (WHERE level = 2) as actions,
    COUNT(*) FILTER (WHERE level = 3) as sub_actions
FROM permissions
WHERE is_active = true
AND module IN ('candidates', 'email_automation', 'vote_show')
GROUP BY module;

-- 4. Check your current user's role and permissions
SELECT
    p.id as user_id,
    p.email,
    p.role_code,
    p.is_active,
    r.name as role_name,
    r.permissions as role_permissions
FROM profiles p
LEFT JOIN roles r ON r.code = p.role_code
WHERE p.id = auth.uid();

-- 5. Check if email_automation.worker.view permission exists and is granted
SELECT
    perm.code,
    perm.name,
    perm.path,
    perm.is_active,
    COALESCE(
        (SELECT granted
         FROM role_permissions rp
         WHERE rp.permission_id = perm.id
         AND rp.role_id = (SELECT id FROM roles WHERE code = (SELECT role_code FROM profiles WHERE id = auth.uid()))
         LIMIT 1),
        false
    ) as granted_to_my_role
FROM permissions perm
WHERE perm.code IN (
    'email_automation_worker_view',
    'email_automation_worker_edit',
    'candidates_scheduled_emails_view'
)
ORDER BY perm.code;

-- 6. Check RPC function permissions
SELECT
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines
WHERE routine_name = 'get_permission_structure'
AND routine_schema = 'public';
