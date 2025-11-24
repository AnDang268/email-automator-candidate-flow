-- ===========================================================================
-- FINAL TEST: Verify Relational Permission System
-- ===========================================================================
-- This is the ONLY thing that matters now (no more JSONB!)
-- ===========================================================================

-- TEST 1: Check if RPC function works and returns email_automation permissions
SELECT
    '🧪 TEST 1: RPC Function for super_admin' as test_name,
    jsonb_pretty(get_role_permissions_relational('super_admin')) as result;

-- TEST 2: Extract only email_automation from RPC result
SELECT
    '🧪 TEST 2: Email Automation Permissions Only' as test_name,
    jsonb_pretty(
        (get_role_permissions_relational('super_admin'))->'email_automation'
    ) as email_automation_permissions;

-- Expected output should be:
-- {
--   "worker": {
--     "view": true,
--     "edit": true
--   },
--   "scheduled": {
--     "view": true,
--     "add": true,
--     "edit": true,
--     "delete": true
--   }
-- }

-- TEST 3: Verify relational tables have the data
SELECT
    '🧪 TEST 3: Relational Table Data' as test_name,
    p.code,
    p.path,
    rp.granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
  AND p.path LIKE 'email_automation%'
ORDER BY p.path;

-- TEST 4: Count permissions
SELECT
    '🧪 TEST 4: Permission Count' as test_name,
    COUNT(*) as total_email_automation_permissions,
    COUNT(*) FILTER (WHERE granted = true) as granted_permissions
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
  AND p.path LIKE 'email_automation%';

-- Expected: 6 total, 6 granted

-- TEST 5: Simulate what frontend does
DO $$
DECLARE
    perms JSONB;
    has_worker_view BOOLEAN;
    has_scheduled_view BOOLEAN;
BEGIN
    -- This is what usePermissions hook does
    perms := get_role_permissions_relational('super_admin');

    -- Check nested paths (what frontend checks)
    has_worker_view := (perms->'email_automation'->'worker'->>'view')::boolean;
    has_scheduled_view := (perms->'email_automation'->'scheduled'->>'view')::boolean;

    RAISE NOTICE '==========================================';
    RAISE NOTICE '🎯 FRONTEND SIMULATION TEST';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';

    IF has_worker_view THEN
        RAISE NOTICE '✅ can.viewEmailAutomationWorker() = TRUE';
        RAISE NOTICE '   → "Scheduled Email Worker" tab WILL SHOW in Email Config';
    ELSE
        RAISE WARNING '❌ can.viewEmailAutomationWorker() = FALSE';
        RAISE WARNING '   → "Scheduled Email Worker" tab WILL NOT SHOW!';
    END IF;

    RAISE NOTICE '';

    IF has_scheduled_view THEN
        RAISE NOTICE '✅ can.viewEmailAutomation() = TRUE';
        RAISE NOTICE '   → "Email đã đặt lịch" tab WILL SHOW in Dashboard';
    ELSE
        RAISE WARNING '❌ can.viewEmailAutomation() = FALSE';
        RAISE WARNING '   → "Email đã đặt lịch" tab WILL NOT SHOW!';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '📊 Full permissions structure:';
    RAISE NOTICE '%', jsonb_pretty(perms->'email_automation');
    RAISE NOTICE '==========================================';
END $$;
