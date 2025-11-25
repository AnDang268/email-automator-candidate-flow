-- ============================================================================
-- Add Module-Level Permissions for Basic Modules
-- ============================================================================
-- Basic modules need module-level actions (view, add, edit, delete) so that
-- the Basic Permissions tab can display checkboxes correctly
-- ============================================================================

DO $$
DECLARE
    basic_modules TEXT[] := ARRAY[
        'users',
        'email_logs',
        'email_automation',
        'reports',
        'talent_pool',
        'system',
        'migrations',
        'system_debug'
    ];
    module_name TEXT;
    module_id UUID;
    action_name TEXT;
    action_code TEXT;
    action_path TEXT;
    action_label TEXT;
    action_order INT;
BEGIN
    -- Loop through each basic module
    FOREACH module_name IN ARRAY basic_modules
    LOOP
        -- Get or create module (level 0)
        INSERT INTO permissions (
            code,
            name,
            path,
            module,
            level,
            parent_id,
            is_active,
            metadata
        )
        VALUES (
            module_name,
            INITCAP(REPLACE(module_name, '_', ' ')),
            module_name,
            module_name,
            0,
            NULL,
            true,
            jsonb_build_object(
                'ui_label', INITCAP(REPLACE(module_name, '_', ' ')),
                'ui_order', 10
            )
        )
        ON CONFLICT (code) DO UPDATE SET
            name = EXCLUDED.name,
            is_active = true
        RETURNING id INTO module_id;

        -- If module was not inserted (already exists), get its ID
        IF module_id IS NULL THEN
            SELECT id INTO module_id
            FROM permissions
            WHERE code = module_name AND level = 0;
        END IF;

        -- Add module-level actions: view, add, edit, delete
        FOR i IN 1..4 LOOP
            CASE i
                WHEN 1 THEN
                    action_name := 'view';
                    action_label := 'Xem';
                    action_order := 1;
                WHEN 2 THEN
                    action_name := 'add';
                    action_label := 'Thêm';
                    action_order := 2;
                WHEN 3 THEN
                    action_name := 'edit';
                    action_label := 'Sửa';
                    action_order := 3;
                WHEN 4 THEN
                    action_name := 'delete';
                    action_label := 'Xóa';
                    action_order := 4;
            END CASE;

            action_code := module_name || '_' || action_name;
            action_path := module_name || '.' || action_name;

            -- Insert action permission (level 1)
            INSERT INTO permissions (
                code,
                name,
                path,
                module,
                level,
                parent_id,
                is_active,
                metadata
            )
            VALUES (
                action_code,
                action_label || ' ' || INITCAP(REPLACE(module_name, '_', ' ')),
                action_path,
                module_name,
                1,
                module_id,
                true,
                jsonb_build_object(
                    'ui_label', action_label,
                    'ui_order', action_order
                )
            )
            ON CONFLICT (code) DO UPDATE SET
                name = EXCLUDED.name,
                parent_id = EXCLUDED.parent_id,
                metadata = EXCLUDED.metadata,
                is_active = true;

        END LOOP;

        RAISE NOTICE '✅ Added module-level permissions for: %', module_name;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'Module-level permissions created successfully!';
    RAISE NOTICE '============================================';
END $$;

-- Grant all module-level permissions to super_admin
DO $$
DECLARE
    super_admin_role_id UUID;
    perm_count INTEGER;
BEGIN
    -- Get super_admin role ID
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NOT NULL THEN
        -- Grant all module-level permissions (level 1, path like 'module.action')
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT
            super_admin_role_id,
            p.id,
            true
        FROM permissions p
        WHERE p.level = 1
        AND p.path ~ '^[^.]+\.(view|add|edit|delete)$'  -- Regex: module.action format
        AND p.is_active = true
        ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

        GET DIAGNOSTICS perm_count = ROW_COUNT;

        RAISE NOTICE '✅ Granted % module-level permissions to super_admin', perm_count;
    END IF;
END $$;
