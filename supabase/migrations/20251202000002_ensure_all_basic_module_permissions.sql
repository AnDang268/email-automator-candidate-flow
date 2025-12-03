-- Ensure ALL modules have basic permissions created
-- This ensures all modules appear in the "Phân quyền cơ bản" section

-- ===========================================================================
-- Create or update basic module permissions (level 0)
-- ===========================================================================
DO $$
DECLARE
    modules_data JSONB := '[
        {"code": "users", "name": "Users", "ui_label": "Người dùng", "ui_order": 1},
        {"code": "applications", "name": "Applications", "ui_label": "Đơn ứng tuyển", "ui_order": 2},
        {"code": "email_templates", "name": "Email Templates", "ui_label": "Email Templates", "ui_order": 3},
        {"code": "email_logs", "name": "Email Logs", "ui_label": "Email Logs", "ui_order": 4},
        {"code": "email_automation", "name": "Email Automation", "ui_label": "Email Automation", "ui_order": 5},
        {"code": "reports", "name": "Reports", "ui_label": "Báo cáo", "ui_order": 6},
        {"code": "talent_pool", "name": "Talent Pool", "ui_label": "Talent Pool", "ui_order": 7},
        {"code": "system", "name": "System", "ui_label": "Hệ thống", "ui_order": 8},
        {"code": "network", "name": "Network", "ui_label": "Mạng lưới", "ui_order": 9},
        {"code": "contracts", "name": "Contracts", "ui_label": "Hợp đồng", "ui_order": 10},
        {"code": "assets", "name": "Assets", "ui_label": "Tài sản", "ui_order": 11},
        {"code": "analytics", "name": "Analytics", "ui_label": "Thống kê", "ui_order": 12},
        {"code": "calendar", "name": "Calendar", "ui_label": "Lịch", "ui_order": 13},
        {"code": "user_resources", "name": "User Resources", "ui_label": "Tài nguyên người dùng", "ui_order": 14},
        {"code": "evaluation", "name": "Evaluation", "ui_label": "Đánh giá", "ui_order": 15},
        {"code": "routing_templates", "name": "Routing Templates", "ui_label": "Routing Templates", "ui_order": 16},
        {"code": "master_data", "name": "Master Data", "ui_label": "Master Data", "ui_order": 17},
        {"code": "migrations", "name": "Migrations", "ui_label": "Migrations", "ui_order": 18},
        {"code": "system_debug", "name": "System Debug", "ui_label": "System Debug", "ui_order": 19}
    ]'::jsonb;
    module_item JSONB;
    module_code TEXT;
    module_name TEXT;
    ui_label TEXT;
    ui_order INT;
BEGIN
    RAISE NOTICE '=== Creating basic module permissions (level 0) ===';

    -- Loop through each module
    FOR module_item IN SELECT * FROM jsonb_array_elements(modules_data)
    LOOP
        module_code := module_item->>'code';
        module_name := module_item->>'name';
        ui_label := module_item->>'ui_label';
        ui_order := (module_item->>'ui_order')::int;

        -- Create or update level 0 module entry
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            module_code,
            module_name,
            module_code,
            module_code,
            0,
            NULL,
            true,
            jsonb_build_object(
                'ui_label', ui_label,
                'ui_order', ui_order,
                'description', 'Module: ' || module_name
            )
        )
        ON CONFLICT (code) DO UPDATE SET
            level = 0,
            path = module_code,
            module = module_code,
            is_active = true,
            metadata = jsonb_build_object(
                'ui_label', ui_label,
                'ui_order', ui_order,
                'description', 'Module: ' || module_name
            );

        RAISE NOTICE '✅ Created/updated module: %', module_code;
    END LOOP;
END $$;

-- ===========================================================================
-- Create basic actions (level 1) for all modules
-- ===========================================================================
DO $$
DECLARE
    module_codes TEXT[] := ARRAY[
        'users', 'applications', 'email_templates', 'email_logs', 'email_automation',
        'reports', 'talent_pool', 'system', 'network', 'contracts', 'assets',
        'analytics', 'calendar', 'user_resources', 'evaluation', 'routing_templates',
        'master_data', 'migrations', 'system_debug', 'vote_show'
    ];
    module_code TEXT;
    module_id UUID;
    action TEXT;
    actions TEXT[] := ARRAY['view', 'add', 'edit', 'delete'];
    action_labels JSONB := '{
        "view": "Xem",
        "add": "Thêm",
        "edit": "Sửa",
        "delete": "Xóa"
    }'::jsonb;
BEGIN
    RAISE NOTICE '=== Creating basic action permissions (level 1) ===';

    FOREACH module_code IN ARRAY module_codes
    LOOP
        -- Get module ID
        SELECT id INTO module_id
        FROM permissions
        WHERE code = module_code AND level = 0;

        IF module_id IS NULL THEN
            RAISE NOTICE '⚠️  Module % not found at level 0, skipping', module_code;
            CONTINUE;
        END IF;

        -- Create each action for this module
        FOREACH action IN ARRAY actions
        LOOP
            INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
            VALUES (
                module_code || '.' || action,
                INITCAP(action),
                module_code || '.' || action,
                module_code,
                1,
                module_id,
                true,
                jsonb_build_object(
                    'ui_label', action_labels->>action,
                    'ui_type', 'BASIC_ACTION',
                    'description', INITCAP(action) || ' permission for ' || module_code
                )
            )
            ON CONFLICT (code) DO UPDATE SET
                level = 1,
                parent_id = module_id,
                path = module_code || '.' || action,
                module = module_code,
                is_active = true,
                metadata = jsonb_build_object(
                    'ui_label', action_labels->>action,
                    'ui_type', 'BASIC_ACTION',
                    'description', INITCAP(action) || ' permission for ' || module_code
                );
        END LOOP;

        RAISE NOTICE '  ✅ Created actions for: %', module_code;
    END LOOP;
END $$;

-- ===========================================================================
-- Grant all basic permissions to super_admin
-- ===========================================================================
DO $$
DECLARE
    super_admin_role_id UUID;
    granted_count INT := 0;
BEGIN
    -- Get super_admin role id
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE NOTICE '⚠️  super_admin role not found, skipping grants';
        RETURN;
    END IF;

    -- Grant all basic action permissions (level 1) to super_admin
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.level = 1
    AND p.path LIKE '%.view' OR p.path LIKE '%.add' OR p.path LIKE '%.edit' OR p.path LIKE '%.delete'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    GET DIAGNOSTICS granted_count = ROW_COUNT;

    RAISE NOTICE '✅ Granted % basic permissions to super_admin', granted_count;
END $$;

-- ===========================================================================
-- Verify all modules are created
-- ===========================================================================
DO $$
DECLARE
    module_count INT;
    expected_modules TEXT[] := ARRAY[
        'users', 'applications', 'email_templates', 'email_logs', 'email_automation',
        'reports', 'talent_pool', 'system', 'network', 'contracts', 'assets',
        'analytics', 'calendar', 'user_resources', 'evaluation', 'routing_templates',
        'master_data', 'migrations', 'system_debug', 'vote_show', 'candidates'
    ];
    missing_modules TEXT[];
BEGIN
    RAISE NOTICE '=== Verification ===';

    -- Check how many level 0 modules we have
    SELECT COUNT(*) INTO module_count
    FROM permissions
    WHERE level = 0;

    RAISE NOTICE 'Total level 0 modules: %', module_count;

    -- Check for missing modules
    SELECT array_agg(m) INTO missing_modules
    FROM unnest(expected_modules) m
    WHERE NOT EXISTS (
        SELECT 1 FROM permissions
        WHERE code = m AND level = 0
    );

    IF missing_modules IS NOT NULL THEN
        RAISE NOTICE '⚠️  Missing modules: %', missing_modules;
    ELSE
        RAISE NOTICE '✅ All expected modules exist';
    END IF;

    -- Show sample of created permissions
    RAISE NOTICE 'Sample of basic permissions created:';
    FOR module_count IN
        SELECT 1 FROM permissions
        WHERE level = 1 AND path LIKE '%.view'
        LIMIT 5
    LOOP
        RAISE NOTICE '  - %', (SELECT code FROM permissions WHERE level = 1 AND path LIKE '%.view' LIMIT 1 OFFSET module_count - 1);
    END LOOP;
END $$;
