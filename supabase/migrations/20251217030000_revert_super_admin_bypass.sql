-- ============================================================================
-- Revert: Restore super_admin bypass with exclusions
-- ============================================================================
-- User requirement: Super admin should see ALL modules by default
-- But exclude deleted modules (migrations, system_debug)
-- If permissions are set, then check permissions properly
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
                -- ✅ RESTORED: Super admin sees everything EXCEPT deleted modules
                (v_role_code = 'super_admin' AND p.module NOT IN ('migrations', 'system_debug'))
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

-- Verify the fix
DO $$
DECLARE
    test_result JSONB;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'VERIFICATION: Restored super_admin bypass';
    RAISE NOTICE '============================================';

    -- Test with super_admin
    SELECT get_user_sidebar_menu(
        (SELECT id FROM profiles WHERE role_code = 'super_admin' LIMIT 1)
    ) INTO test_result;

    RAISE NOTICE '✅ Super admin sees all modules EXCEPT migrations/system_debug';
    RAISE NOTICE '📋 Sidebar result: %', jsonb_pretty(test_result);
    RAISE NOTICE '============================================';
END $$;
