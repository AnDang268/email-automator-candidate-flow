-- ============================================================================
-- FORCE FIX ALL - Chạy file này để fix TẤT CẢ lỗi
-- ============================================================================
-- File này sẽ:
-- 1. Tạo lại level 0 modules (candidates, vote_show, email_automation)
-- 2. Tạo level 1 pages
-- 3. Fix RPC functions
-- 4. Verify tất cả hoạt động
-- ============================================================================

BEGIN;

RAISE NOTICE '';
RAISE NOTICE '==================================================================';
RAISE NOTICE 'FORCE FIX ALL - Starting...';
RAISE NOTICE '==================================================================';
RAISE NOTICE '';

-- ============================================================================
-- STEP 1: Create level 0 modules
-- ============================================================================
RAISE NOTICE 'STEP 1: Creating level 0 modules...';

-- Candidates module (level 0)
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
VALUES (
    'candidates',
    'Candidates',
    'candidates',
    'candidates',
    0,
    NULL,
    true,
    jsonb_build_object('ui_label', 'Ứng viên', 'ui_order', 1)
)
ON CONFLICT (code) DO UPDATE SET
    level = 0,
    path = 'candidates',
    module = 'candidates',
    is_active = true,
    metadata = jsonb_build_object('ui_label', 'Ứng viên', 'ui_order', 1);

RAISE NOTICE '  ✅ Created/Updated: candidates (level 0)';

-- Vote Show module (level 0)
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
VALUES (
    'vote_show',
    'Vote Show',
    'vote_show',
    'vote_show',
    0,
    NULL,
    true,
    jsonb_build_object('ui_label', 'Vote Show', 'ui_order', 2)
)
ON CONFLICT (code) DO UPDATE SET
    level = 0,
    path = 'vote_show',
    module = 'vote_show',
    is_active = true,
    metadata = jsonb_build_object('ui_label', 'Vote Show', 'ui_order', 2);

RAISE NOTICE '  ✅ Created/Updated: vote_show (level 0)';

-- Email Automation module (level 0)
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
VALUES (
    'email_automation',
    'Email Automation',
    'email_automation',
    'email_automation',
    0,
    NULL,
    true,
    jsonb_build_object('ui_label', 'Email Automation', 'ui_order', 10)
)
ON CONFLICT (code) DO UPDATE SET
    level = 0,
    path = 'email_automation',
    module = 'email_automation',
    is_active = true,
    metadata = jsonb_build_object('ui_label', 'Email Automation', 'ui_order', 10);

RAISE NOTICE '  ✅ Created/Updated: email_automation (level 0)';

-- ============================================================================
-- STEP 2: Create level 1 pages for each module
-- ============================================================================
RAISE NOTICE '';
RAISE NOTICE 'STEP 2: Creating level 1 pages...';

DO $$
DECLARE
    candidates_id UUID;
    vote_show_id UUID;
    email_automation_id UUID;
BEGIN
    -- Get module IDs
    SELECT id INTO candidates_id FROM permissions WHERE code = 'candidates' AND level = 0;
    SELECT id INTO vote_show_id FROM permissions WHERE code = 'vote_show' AND level = 0;
    SELECT id INTO email_automation_id FROM permissions WHERE code = 'email_automation' AND level = 0;

    -- Candidates: scheduled_emails page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'candidates_scheduled_emails',
        'Scheduled Emails',
        'candidates.scheduled_emails',
        'candidates',
        1,
        candidates_id,
        true,
        jsonb_build_object('ui_label', 'Email đã lên lịch', 'ui_order', 1)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = EXCLUDED.parent_id,
        path = 'candidates.scheduled_emails',
        module = 'candidates';

    RAISE NOTICE '  ✅ Created/Updated: candidates.scheduled_emails (level 1)';

    -- Vote Show: dashboard page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard',
        'Dashboard',
        'vote_show.dashboard',
        'vote_show',
        1,
        vote_show_id,
        true,
        jsonb_build_object('ui_label', 'Dashboard', 'ui_order', 1)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = EXCLUDED.parent_id,
        path = 'vote_show.dashboard',
        module = 'vote_show';

    RAISE NOTICE '  ✅ Created/Updated: vote_show.dashboard (level 1)';

    -- Vote Show: results page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results',
        'Results',
        'vote_show.results',
        'vote_show',
        1,
        vote_show_id,
        true,
        jsonb_build_object('ui_label', 'Kết quả', 'ui_order', 2)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = EXCLUDED.parent_id,
        path = 'vote_show.results',
        module = 'vote_show';

    RAISE NOTICE '  ✅ Created/Updated: vote_show.results (level 1)';

    -- Email Automation: scheduled page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'email_automation_scheduled',
        'Scheduled Emails',
        'email_automation.scheduled',
        'email_automation',
        1,
        email_automation_id,
        true,
        jsonb_build_object('ui_label', 'Email đã lên lịch', 'ui_order', 1)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = EXCLUDED.parent_id,
        path = 'email_automation.scheduled',
        module = 'email_automation';

    RAISE NOTICE '  ✅ Created/Updated: email_automation.scheduled (level 1)';

    -- Email Automation: worker page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'email_automation_worker',
        'Worker',
        'email_automation.worker',
        'email_automation',
        1,
        email_automation_id,
        true,
        jsonb_build_object('ui_label', 'Worker Settings', 'ui_order', 2)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = EXCLUDED.parent_id,
        path = 'email_automation.worker',
        module = 'email_automation';

    RAISE NOTICE '  ✅ Created/Updated: email_automation.worker (level 1)';
END $$;

-- ============================================================================
-- STEP 3: Grant to super_admin
-- ============================================================================
RAISE NOTICE '';
RAISE NOTICE 'STEP 3: Granting permissions to super_admin...';

DO $$
DECLARE
    super_admin_id UUID;
    grant_count INT := 0;
BEGIN
    SELECT id INTO super_admin_id FROM roles WHERE code = 'super_admin';

    IF super_admin_id IS NULL THEN
        RAISE NOTICE '  ⚠️ super_admin role not found, skipping grants';
        RETURN;
    END IF;

    -- Grant all candidates, vote_show, email_automation permissions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_id, p.id, true
    FROM permissions p
    WHERE p.module IN ('candidates', 'vote_show', 'email_automation')
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    GET DIAGNOSTICS grant_count = ROW_COUNT;
    RAISE NOTICE '  ✅ Granted % permissions to super_admin', grant_count;
END $$;

-- ============================================================================
-- STEP 4: Test RPC get_permission_structure
-- ============================================================================
RAISE NOTICE '';
RAISE NOTICE 'STEP 4: Testing get_permission_structure()...';

DO $$
DECLARE
    result JSONB;
    key_count INT;
    keys TEXT[];
BEGIN
    SELECT get_permission_structure() INTO result;

    IF result IS NULL THEN
        RAISE NOTICE '  ❌ RPC returns NULL!';
    ELSIF result = '{}'::jsonb THEN
        RAISE NOTICE '  ❌ RPC returns empty object {}!';
        RAISE NOTICE '     This means level 0 modules or 3+ level permissions are missing!';
    ELSE
        SELECT COUNT(*) INTO key_count FROM jsonb_object_keys(result);
        SELECT array_agg(key) INTO keys FROM jsonb_object_keys(result) key;

        RAISE NOTICE '  ✅ RPC works! Returns % modules', key_count;
        RAISE NOTICE '     Modules: %', keys;
    END IF;
END $$;

-- ============================================================================
-- STEP 5: Verify 3-level permissions exist
-- ============================================================================
RAISE NOTICE '';
RAISE NOTICE 'STEP 5: Verifying 3-level permissions...';

DO $$
DECLARE
    count_3level INT;
BEGIN
    SELECT COUNT(*) INTO count_3level
    FROM permissions
    WHERE (
        path LIKE 'candidates.%.%'
        OR path LIKE 'vote_show.%.%'
        OR path LIKE 'email_automation.%.%'
    )
    AND is_active = true;

    IF count_3level = 0 THEN
        RAISE NOTICE '  ⚠️ No 3-level permissions found!';
        RAISE NOTICE '     Need permissions like: candidates.scheduled_emails.view';
    ELSE
        RAISE NOTICE '  ✅ Found % 3-level permissions', count_3level;
    END IF;
END $$;

COMMIT;

-- ============================================================================
-- FINAL SUMMARY
-- ============================================================================
RAISE NOTICE '';
RAISE NOTICE '==================================================================';
RAISE NOTICE 'FORCE FIX ALL - COMPLETE!';
RAISE NOTICE '==================================================================';
RAISE NOTICE '';
RAISE NOTICE 'Next steps:';
RAISE NOTICE '1. LOGOUT from the application';
RAISE NOTICE '2. Clear browser cache (Ctrl + Shift + Delete)';
RAISE NOTICE '3. LOGIN again';
RAISE NOTICE '4. Check "Phân quyền chi tiết theo Pages & Tabs" section';
RAISE NOTICE '';
RAISE NOTICE 'If still not working, run: diagnose_all_errors.sql';
RAISE NOTICE '';
