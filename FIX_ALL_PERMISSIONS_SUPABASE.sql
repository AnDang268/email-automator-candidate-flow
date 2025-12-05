-- ===========================================================================
-- 🔧 FIX ALL PERMISSIONS ISSUES (Supabase Compatible)
-- ===========================================================================
-- This script fixes:
-- 1. Vote_show permissions (direct grants)
-- 2. Worker permissions (direct grants)
-- 3. Verifies granular permissions structure
--
-- ✅ COMPATIBLE WITH: Supabase SQL Editor, pgAdmin, any PostgreSQL client
-- ===========================================================================

-- STEP 1: Grant vote_show Permissions to super_admin
DO $$
DECLARE
    super_admin_role_id uuid;
    vote_show_perm_id uuid;
    dashboard_view_id uuid;
    dashboard_edit_id uuid;
    results_view_id uuid;
    results_export_id uuid;
BEGIN
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '🔧 STEP 1: Grant vote_show Permissions to super_admin';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

    -- Get super_admin role ID
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin'
    LIMIT 1;

    IF super_admin_role_id IS NULL THEN
        RAISE EXCEPTION 'super_admin role not found!';
    END IF;

    RAISE NOTICE '✅ Found super_admin role';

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
        RAISE NOTICE '✅ Granted vote_show module permission';
    ELSE
        RAISE NOTICE '⚠️  vote_show module permission not found';
    END IF;

    -- Grant vote_show granular permissions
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
        RAISE NOTICE '✅ Granted vote_show.dashboard.view';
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
        RAISE NOTICE '✅ Granted vote_show.dashboard.edit';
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
        RAISE NOTICE '✅ Granted vote_show.results.view';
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
        RAISE NOTICE '✅ Granted vote_show.results.export';
    END IF;

END $$;

-- STEP 2: Grant Worker Permissions to super_admin
DO $$
DECLARE
    super_admin_role_id uuid;
    worker_view_id uuid;
    worker_edit_id uuid;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '🔧 STEP 2: Grant Worker Permissions to super_admin';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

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
        RAISE NOTICE '✅ Granted email_automation.worker.view';
    ELSE
        RAISE NOTICE '⚠️  email_automation.worker.view permission not found - need to run migration!';
    END IF;

    -- Grant worker edit
    IF worker_edit_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (super_admin_role_id, worker_edit_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        RAISE NOTICE '✅ Granted email_automation.worker.edit';
    ELSE
        RAISE NOTICE '⚠️  email_automation.worker.edit permission not found - need to run migration!';
    END IF;

END $$;

-- STEP 3: Verify Grants
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '✅ STEP 3: Verification Queries';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Run these queries manually to verify:';
    RAISE NOTICE '';
    RAISE NOTICE '1. Check permissions count by module:';
    RAISE NOTICE '   SELECT p.module, COUNT(*) as granted_permissions';
    RAISE NOTICE '   FROM role_permissions rp';
    RAISE NOTICE '   JOIN permissions p ON p.id = rp.permission_id';
    RAISE NOTICE '   JOIN roles r ON r.id = rp.role_id';
    RAISE NOTICE '   WHERE r.code = ''super_admin''';
    RAISE NOTICE '   AND p.module IN (''vote_show'', ''email_automation'')';
    RAISE NOTICE '   GROUP BY p.module;';
    RAISE NOTICE '';
    RAISE NOTICE '2. Check vote_show permissions detail:';
    RAISE NOTICE '   SELECT p.code, p.name, p.path';
    RAISE NOTICE '   FROM role_permissions rp';
    RAISE NOTICE '   JOIN permissions p ON p.id = rp.permission_id';
    RAISE NOTICE '   JOIN roles r ON r.id = rp.role_id';
    RAISE NOTICE '   WHERE r.code = ''super_admin'' AND p.module = ''vote_show'';';
    RAISE NOTICE '';
    RAISE NOTICE '3. Check worker permissions:';
    RAISE NOTICE '   SELECT p.code, p.name';
    RAISE NOTICE '   FROM role_permissions rp';
    RAISE NOTICE '   JOIN permissions p ON p.id = rp.permission_id';
    RAISE NOTICE '   JOIN roles r ON r.id = rp.role_id';
    RAISE NOTICE '   WHERE r.code = ''super_admin'' AND p.path LIKE ''%worker%'';';
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '🎉 COMPLETE!';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Run verification queries above';
    RAISE NOTICE '2. Rebuild frontend: npm run build';
    RAISE NOTICE '3. Restart server: pm2 restart email-automator';
    RAISE NOTICE '4. Clear browser cache: Ctrl + Shift + Delete';
    RAISE NOTICE '5. Logout and login again to reload permissions';
    RAISE NOTICE '';
    RAISE NOTICE 'Expected results:';
    RAISE NOTICE '✅ vote_show appears in basic permissions list';
    RAISE NOTICE '✅ Worker Settings appears in Cấu hình hệ thống > Email tab';
    RAISE NOTICE '';
END $$;

-- Optional: Run verification query automatically
SELECT
    p.module,
    COUNT(*) as granted_permissions
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.module IN ('vote_show', 'email_automation')
GROUP BY p.module
ORDER BY p.module;
