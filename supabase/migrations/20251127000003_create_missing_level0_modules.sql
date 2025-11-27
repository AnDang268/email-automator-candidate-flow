-- Create missing level 0 modules for granular permissions
-- This fixes the empty RPC result issue

-- 1. Create candidates module (level 0) if not exists
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
VALUES (
    'candidates',
    'Candidates',
    'candidates',
    'candidates',
    0,
    NULL,
    true,
    jsonb_build_object(
        'ui_label', 'Ứng viên',
        'ui_order', 1,
        'description', 'Quản lý ứng viên'
    )
)
ON CONFLICT (code) DO UPDATE SET
    level = 0,
    path = 'candidates',
    module = 'candidates',
    is_active = true;

-- 2. Create vote_show module (level 0) if not exists
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
VALUES (
    'vote_show',
    'Vote Show',
    'vote_show',
    'vote_show',
    0,
    NULL,
    true,
    jsonb_build_object(
        'ui_label', 'Vote Show',
        'ui_order', 2,
        'description', 'Quản lý Vote Show'
    )
)
ON CONFLICT (code) DO UPDATE SET
    level = 0,
    path = 'vote_show',
    module = 'vote_show',
    is_active = true;

-- 3. Verify email_automation module (level 0) exists (created in previous migration)
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
VALUES (
    'email_automation',
    'Email Automation',
    'email_automation',
    'email_automation',
    0,
    NULL,
    true,
    jsonb_build_object(
        'ui_label', 'Email Automation',
        'ui_order', 10,
        'description', 'Tự động hóa email'
    )
)
ON CONFLICT (code) DO UPDATE SET
    level = 0,
    path = 'email_automation',
    module = 'email_automation',
    is_active = true;

-- 4. Now create level 1 pages for candidates module
DO $$
DECLARE
    candidates_module_id UUID;
BEGIN
    -- Get candidates module id
    SELECT id INTO candidates_module_id
    FROM permissions
    WHERE code = 'candidates' AND level = 0;

    -- Create scheduled_emails page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'candidates_scheduled_emails',
        'Scheduled Emails',
        'candidates.scheduled_emails',
        'candidates',
        1,
        candidates_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Email đã lên lịch',
            'ui_order', 1
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = candidates_module_id,
        path = 'candidates.scheduled_emails',
        module = 'candidates';

    RAISE NOTICE '✅ Created candidates module hierarchy';
END $$;

-- 5. Create level 1 pages for vote_show module
DO $$
DECLARE
    vote_show_module_id UUID;
BEGIN
    -- Get vote_show module id
    SELECT id INTO vote_show_module_id
    FROM permissions
    WHERE code = 'vote_show' AND level = 0;

    -- Create dashboard page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard',
        'Dashboard',
        'vote_show.dashboard',
        'vote_show',
        1,
        vote_show_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Dashboard',
            'ui_order', 1
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = vote_show_module_id,
        path = 'vote_show.dashboard',
        module = 'vote_show';

    -- Create results page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results',
        'Results',
        'vote_show.results',
        'vote_show',
        1,
        vote_show_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Kết quả',
            'ui_order', 2
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = vote_show_module_id,
        path = 'vote_show.results',
        module = 'vote_show';

    RAISE NOTICE '✅ Created vote_show module hierarchy';
END $$;

-- 6. Create level 1 page for email_automation module
DO $$
DECLARE
    email_automation_module_id UUID;
BEGIN
    -- Get email_automation module id
    SELECT id INTO email_automation_module_id
    FROM permissions
    WHERE code = 'email_automation' AND level = 0;

    -- Create worker page (level 1)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'email_automation_worker',
        'Worker',
        'email_automation.worker',
        'email_automation',
        1,
        email_automation_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Worker Settings',
            'ui_order', 2
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = email_automation_module_id,
        path = 'email_automation.worker',
        module = 'email_automation';

    RAISE NOTICE '✅ Created email_automation module hierarchy';
END $$;

-- 7. Grant all new permissions to super_admin
DO $$
DECLARE
    super_admin_role_id UUID;
BEGIN
    -- Get super_admin role id
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE NOTICE '⚠️  super_admin role not found, skipping grants';
        RETURN;
    END IF;

    -- Grant all candidates permissions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.module = 'candidates'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant all vote_show permissions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.module = 'vote_show'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant all email_automation permissions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.module = 'email_automation'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    RAISE NOTICE '✅ Granted all permissions to super_admin';
END $$;

-- 8. Verify the fix
DO $$
DECLARE
    result JSONB;
    key_count INT;
BEGIN
    RAISE NOTICE '=== Verifying Fix ===';

    -- Call RPC
    SELECT get_permission_structure() INTO result;

    -- Count keys
    SELECT COUNT(*) INTO key_count
    FROM jsonb_object_keys(result);

    IF key_count = 0 THEN
        RAISE NOTICE '❌ RPC still returns empty object';
    ELSE
        RAISE NOTICE '✅ RPC now returns % modules', key_count;
        RAISE NOTICE 'Modules: %', (SELECT array_agg(key) FROM jsonb_object_keys(result) key);
    END IF;
END $$;
