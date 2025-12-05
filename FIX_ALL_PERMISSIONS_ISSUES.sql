-- ===========================================================================
-- 🔧 FIX ALL PERMISSIONS ISSUES
-- ===========================================================================
-- This script fixes:
-- 1. Vote_show permissions (direct grants)
-- 2. Worker permissions (direct grants)
-- 3. Verifies granular permissions structure
--
-- Run this on your production database
-- ===========================================================================

\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo '🔍 STEP 1: Verify Permissions Structure'
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'

-- Check vote_show permissions
\echo ''
\echo '📊 vote_show permissions:'
SELECT
    code,
    name,
    level,
    path,
    is_active
FROM permissions
WHERE module = 'vote_show'
ORDER BY level, code;

-- Check email_automation.worker permissions
\echo ''
\echo '📊 email_automation.worker permissions:'
SELECT
    code,
    name,
    level,
    path,
    is_active
FROM permissions
WHERE module = 'email_automation'
AND path LIKE '%worker%'
ORDER BY level, code;

-- Check candidates.scheduled_emails permissions
\echo ''
\echo '📊 candidates.scheduled_emails permissions:'
SELECT
    code,
    name,
    level,
    path,
    is_active
FROM permissions
WHERE module = 'candidates'
AND path LIKE '%scheduled_emails%'
ORDER BY level, code;

\echo ''
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo '🔧 STEP 2: Grant vote_show Permissions to super_admin'
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'

DO $$
DECLARE
    super_admin_role_id uuid;
    vote_show_perm_id uuid;
    dashboard_view_id uuid;
    dashboard_edit_id uuid;
    results_view_id uuid;
    results_export_id uuid;
    affected_count int;
BEGIN
    -- Get super_admin role ID
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin'
    LIMIT 1;

    IF super_admin_role_id IS NULL THEN
        RAISE EXCEPTION 'super_admin role not found!';
    END IF;

    \echo '✅ Found super_admin role'

    -- Get vote_show module permission
    SELECT id INTO vote_show_perm_id
    FROM permissions
    WHERE code = 'vote_show'
    AND level = 0
    AND is_active = true
    LIMIT 1;

    -- Grant vote_show module
    IF vote_show_perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, vote_show_perm_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        \echo '✅ Granted vote_show module permission'
    ELSE
        \echo '⚠️  vote_show module permission not found'
    END IF;

    -- Get and grant vote_show granular permissions
    -- dashboard view
    SELECT id INTO dashboard_view_id
    FROM permissions
    WHERE code = 'vote_show_dashboard_view'
    AND is_active = true
    LIMIT 1;

    IF dashboard_view_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, dashboard_view_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        \echo '✅ Granted vote_show.dashboard.view'
    END IF;

    -- dashboard edit
    SELECT id INTO dashboard_edit_id
    FROM permissions
    WHERE code = 'vote_show_dashboard_edit'
    AND is_active = true
    LIMIT 1;

    IF dashboard_edit_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, dashboard_edit_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        \echo '✅ Granted vote_show.dashboard.edit'
    END IF;

    -- results view
    SELECT id INTO results_view_id
    FROM permissions
    WHERE code = 'vote_show_results_view'
    AND is_active = true
    LIMIT 1;

    IF results_view_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, results_view_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        \echo '✅ Granted vote_show.results.view'
    END IF;

    -- results export
    SELECT id INTO results_export_id
    FROM permissions
    WHERE code = 'vote_show_results_export'
    AND is_active = true
    LIMIT 1;

    IF results_export_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, results_export_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        \echo '✅ Granted vote_show.results.export'
    END IF;

END $$;

\echo ''
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo '🔧 STEP 3: Grant Worker Permissions to super_admin'
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'

DO $$
DECLARE
    super_admin_role_id uuid;
    worker_view_id uuid;
    worker_edit_id uuid;
BEGIN
    -- Get super_admin role ID
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin'
    LIMIT 1;

    -- Get worker permissions
    SELECT id INTO worker_view_id
    FROM permissions
    WHERE code = 'email_automation_worker_view'
    AND is_active = true
    LIMIT 1;

    SELECT id INTO worker_edit_id
    FROM permissions
    WHERE code = 'email_automation_worker_edit'
    AND is_active = true
    LIMIT 1;

    -- Grant worker view
    IF worker_view_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, worker_view_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        \echo '✅ Granted email_automation.worker.view'
    ELSE
        \echo '⚠️  email_automation.worker.view permission not found - need to run migration!'
    END IF;

    -- Grant worker edit
    IF worker_edit_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, worker_edit_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        \echo '✅ Granted email_automation.worker.edit'
    ELSE
        \echo '⚠️  email_automation.worker.edit permission not found - need to run migration!'
    END IF;

END $$;

\echo ''
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo '✅ STEP 4: Verify Grants'
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'

\echo ''
\echo '📊 super_admin permissions count by module:'
SELECT
    p.module,
    COUNT(*) as granted_permissions
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.module IN ('vote_show', 'email_automation', 'candidates')
GROUP BY p.module
ORDER BY p.module;

\echo ''
\echo '📊 super_admin vote_show permissions detail:'
SELECT
    p.code,
    p.name,
    p.path,
    p.level
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.module = 'vote_show'
ORDER BY p.level, p.code;

\echo ''
\echo '📊 super_admin worker permissions detail:'
SELECT
    p.code,
    p.name,
    p.path,
    p.level
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.path LIKE '%worker%'
ORDER BY p.code;

\echo ''
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo '🎉 COMPLETE!'
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo ''
\echo 'Next steps:'
\echo '1. Rebuild frontend: npm run build'
\echo '2. Restart server: pm2 restart email-automator'
\echo '3. Clear browser cache: Ctrl + Shift + Delete'
\echo '4. Hard refresh: Ctrl + F5'
\echo '5. Logout and login again to reload permissions'
\echo ''
\echo 'Expected results:'
\echo '✅ vote_show appears in basic permissions list'
\echo '✅ Worker Settings tab appears in Email Config'
\echo '✅ Granular permissions table visible (may still show loading if RPC broken)'
\echo ''
