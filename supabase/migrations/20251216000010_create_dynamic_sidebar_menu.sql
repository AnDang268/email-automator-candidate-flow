-- ============================================================================
-- Create Dynamic Sidebar Menu System
-- ============================================================================
-- This migration adds menu metadata to permissions table and creates RPC
-- function to dynamically load sidebar menu from database
-- ============================================================================

-- Step 1: Add menu metadata to existing level-0 modules
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '🔧 Adding menu metadata to level-0 modules...';

    -- Ứng viên group
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/?tab=candidates"'
            ),
            '{menu_icon}', '"Users"'
        ),
        '{menu_group}', '"Ứng viên"'
    )
    WHERE code = 'candidates' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/analytics"'
            ),
            '{menu_icon}', '"BarChart3"'
        ),
        '{menu_group}', '"Ứng viên"'
    )
    WHERE code = 'analytics' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/routing-templates"'
            ),
            '{menu_icon}', '"Settings"'
        ),
        '{menu_group}', '"Ứng viên"'
    )
    WHERE code = 'routing_templates' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/calendar"'
            ),
            '{menu_icon}', '"Calendar"'
        ),
        '{menu_group}', '"Ứng viên"'
    )
    WHERE code = 'calendar' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/evaluation-report"'
            ),
            '{menu_icon}', '"Star"'
        ),
        '{menu_group}', '"Ứng viên"'
    )
    WHERE code = 'evaluation' AND level = 0;

    -- Voting group
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/voting"'
            ),
            '{menu_icon}', '"Vote"'
        ),
        '{menu_group}', '"Voting"'
    )
    WHERE code = 'vote_show' AND level = 0;

    -- Tài sản group
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/assets"'
            ),
            '{menu_icon}', '"Package"'
        ),
        '{menu_group}', '"Tài sản"'
    )
    WHERE code = 'assets' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/network"'
            ),
            '{menu_icon}', '"Wifi"'
        ),
        '{menu_group}', '"Tài sản"'
    )
    WHERE code = 'network' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/user-resources"'
            ),
            '{menu_icon}', '"UserCog"'
        ),
        '{menu_group}', '"Tài sản"'
    )
    WHERE code = 'user_resources' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/contracts"'
            ),
            '{menu_icon}', '"ScrollText"'
        ),
        '{menu_group}', '"Tài sản"'
    )
    WHERE code = 'contracts' AND level = 0;

    -- Tài liệu group
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/wiki"'
            ),
            '{menu_icon}', '"BookOpen"'
        ),
        '{menu_group}', '"Tài liệu"'
    )
    WHERE code = 'wiki' AND level = 0;

    -- Quản trị group
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/users"'
            ),
            '{menu_icon}', '"UserSearch"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'users' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/system-admin"'
            ),
            '{menu_icon}', '"Settings"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'system' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/master-data-management"'
            ),
            '{menu_icon}', '"Database"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'master_data' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/employees"'
            ),
            '{menu_icon}', '"Users"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'employees' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/permission-matrix"'
            ),
            '{menu_icon}', '"Shield"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'permissions' AND level = 0;

    -- Email Automation
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/email-automation"'
            ),
            '{menu_icon}', '"Mail"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'email_automation' AND level = 0;

    -- Email Logs
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/email-logs"'
            ),
            '{menu_icon}', '"Mail"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'email_logs' AND level = 0;

    -- Email Templates
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/email-templates"'
            ),
            '{menu_icon}', '"Mail"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'email_templates' AND level = 0;

    -- Talent Pool
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/talent-pool"'
            ),
            '{menu_icon}', '"Target"'
        ),
        '{menu_group}', '"Ứng viên"'
    )
    WHERE code = 'talent_pool' AND level = 0;

    -- System Debug
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/system-debug"'
            ),
            '{menu_icon}', '"TestTube2"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'system_debug' AND level = 0;

    -- Reports
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/reports"'
            ),
            '{menu_icon}', '"FileText"'
        ),
        '{menu_group}', '"Ứng viên"'
    )
    WHERE code = 'reports' AND level = 0;

    -- Migrations
    UPDATE permissions
    SET metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/migrations"'
            ),
            '{menu_icon}', '"Database"'
        ),
        '{menu_group}', '"Quản trị"'
    )
    WHERE code = 'migrations' AND level = 0;

    RAISE NOTICE '✅ Menu metadata added to all modules';
END $$;

-- Step 2: Create RPC function to get user sidebar menu
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_sidebar_menu(p_user_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_user_id UUID;
    v_role_code TEXT;
    result JSONB := '{"groups": []}'::jsonb;
    group_record RECORD;
    item_record RECORD;
    current_group JSONB;
    group_items JSONB[];
BEGIN
    -- Get current user if not provided
    v_user_id := COALESCE(p_user_id, auth.uid());

    IF v_user_id IS NULL THEN
        RETURN '{"error": "User not authenticated", "groups": []}'::jsonb;
    END IF;

    -- Get user role
    SELECT role_code INTO v_role_code
    FROM profiles
    WHERE id = v_user_id;

    IF v_role_code IS NULL THEN
        RETURN '{"error": "User role not found", "groups": []}'::jsonb;
    END IF;

    -- Get all menu groups
    FOR group_record IN
        SELECT DISTINCT
            metadata->>'menu_group' as group_name,
            CASE metadata->>'menu_group'
                WHEN 'Ứng viên' THEN 1
                WHEN 'Voting' THEN 2
                WHEN 'Tài sản' THEN 3
                WHEN 'Tài liệu' THEN 4
                WHEN 'Quản trị' THEN 5
                ELSE 99
            END as sort_order
        FROM permissions
        WHERE level = 0
        AND is_active = true
        AND metadata->>'menu_group' IS NOT NULL
        ORDER BY sort_order
    LOOP
        group_items := ARRAY[]::JSONB[];

        -- Get all menu items in this group that user has permission to view
        FOR item_record IN
            SELECT DISTINCT
                p.code,
                p.name,
                COALESCE(p.metadata->>'ui_label', p.name) as label,
                p.metadata->>'menu_url' as url,
                p.metadata->>'menu_icon' as icon,
                COALESCE((p.metadata->>'ui_order')::int, 9999) as sort_order,
                p.metadata->>'description' as description
            FROM permissions p
            WHERE p.level = 0
            AND p.is_active = true
            AND p.metadata->>'menu_group' = group_record.group_name
            AND p.metadata->>'menu_url' IS NOT NULL
            AND (
                -- Super admin sees everything
                v_role_code = 'super_admin'
                OR
                -- User has at least ONE permission in this module
                EXISTS (
                    SELECT 1
                    FROM role_permissions rp
                    JOIN roles r ON r.id = rp.role_id
                    JOIN permissions perm ON perm.id = rp.permission_id
                    WHERE r.code = v_role_code
                    AND rp.granted = true
                    AND perm.is_active = true
                    AND perm.module = p.code
                )
                OR
                -- Check user-specific permissions (overrides)
                EXISTS (
                    SELECT 1
                    FROM user_permissions up
                    JOIN permissions perm ON perm.id = up.permission_id
                    WHERE up.user_id = v_user_id
                    AND up.granted = true
                    AND perm.is_active = true
                    AND perm.module = p.code
                )
            )
            ORDER BY sort_order, p.code
        LOOP
            group_items := array_append(group_items, jsonb_build_object(
                'code', item_record.code,
                'title', item_record.label,
                'url', item_record.url,
                'icon', item_record.icon,
                'description', COALESCE(item_record.description, ''),
                'adminOnly', false
            ));
        END LOOP;

        -- Only add group if it has items
        IF array_length(group_items, 1) > 0 THEN
            current_group := jsonb_build_object(
                'group', group_record.group_name,
                'collapsible', true,
                'defaultCollapsed', CASE
                    WHEN group_record.group_name IN ('Ứng viên', 'Voting', 'Tài sản') THEN false
                    ELSE true
                END,
                'items', to_jsonb(group_items)
            );

            result := jsonb_set(
                result,
                '{groups}',
                result->'groups' || current_group
            );
        END IF;
    END LOOP;

    RETURN result;
END $$;

-- Step 3: Grant execute permission
GRANT EXECUTE ON FUNCTION get_user_sidebar_menu(UUID) TO authenticated;

-- Step 4: Verify
DO $$
DECLARE
    test_result JSONB;
    group_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'VERIFICATION: Dynamic Sidebar Menu';
    RAISE NOTICE '============================================';

    -- Test with super_admin
    SELECT get_user_sidebar_menu(
        (SELECT id FROM profiles WHERE role_code = 'super_admin' LIMIT 1)
    ) INTO test_result;

    SELECT jsonb_array_length(test_result->'groups') INTO group_count;

    RAISE NOTICE '✅ Created RPC function: get_user_sidebar_menu()';
    RAISE NOTICE '✅ Test result: % menu groups found', group_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Groups:';
    RAISE NOTICE '%', jsonb_pretty(test_result->'groups');
    RAISE NOTICE '============================================';
END $$;
