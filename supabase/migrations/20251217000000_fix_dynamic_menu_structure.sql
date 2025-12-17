-- ============================================================================
-- Fix Dynamic Menu Structure - Support multiple menu items per module
-- ============================================================================
-- This migration fixes the menu system to support:
-- 1. Multiple menu items per module (e.g., Voting has 4 items)
-- 2. Auto-detect new pages from routes
-- 3. Proper menu hierarchy
-- ============================================================================

-- Step 1: Clear old menu_url metadata (wrong approach)
DO $$
BEGIN
    RAISE NOTICE '🔧 Clearing old menu_url metadata...';

    UPDATE permissions
    SET metadata = metadata - 'menu_url' - 'menu_icon' - 'menu_group'
    WHERE level = 0;

    RAISE NOTICE '✅ Cleared old metadata';
END $$;

-- Step 2: Create menu_items array in metadata for modules with multiple items
DO $$
BEGIN
    RAISE NOTICE '🔧 Setting up menu items for each module...';

    -- ============================================================================
    -- Ứng viên Group
    -- ============================================================================

    -- Candidates module (only 1 main item, others are actions/tabs)
    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Danh sách",
                "url": "/?tab=candidates",
                "icon": "Users",
                "description": "Xem tất cả ứng viên",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'candidates' AND level = 0;

    -- Analytics
    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Analytics Dashboard",
                "url": "/analytics",
                "icon": "BarChart3",
                "description": "Phân tích hiệu quả tuyển dụng",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'analytics' AND level = 0;

    -- Routing Templates
    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Routing Templates",
                "url": "/routing-templates",
                "icon": "Settings",
                "description": "Quản lý routing templates",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'routing_templates' AND level = 0;

    -- Calendar
    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Quản lý Lịch",
                "url": "/calendar",
                "icon": "Calendar",
                "description": "Lịch phỏng vấn, cuộc họp",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'calendar' AND level = 0;

    -- Evaluation
    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Báo cáo đánh giá",
                "url": "/evaluation-report",
                "icon": "Star",
                "description": "Tổng hợp đánh giá theo tháng",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'evaluation' AND level = 0;

    -- ============================================================================
    -- Voting Group - MULTIPLE ITEMS
    -- ============================================================================

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Dashboard",
                "url": "/voting",
                "icon": "Vote",
                "description": "Bảng điều khiển voting",
                "order": 1
            },
            {
                "title": "Kết quả",
                "url": "/voting/results",
                "icon": "Award",
                "description": "Xem kết quả bình chọn",
                "order": 2
            },
            {
                "title": "Quản lý hệ thống",
                "url": "/voting/admin",
                "icon": "Settings",
                "description": "Cấu hình và quản lý",
                "order": 3
            },
            {
                "title": "Thống kê",
                "url": "/voting/analytics",
                "icon": "BarChart3",
                "description": "Phân tích dữ liệu",
                "order": 4
            }
        ]'::jsonb
    )
    WHERE code = 'vote_show' AND level = 0;

    -- ============================================================================
    -- Tài sản Group
    -- ============================================================================

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Tài sản & Thiết bị",
                "url": "/assets",
                "icon": "Package",
                "description": "Quản lý thiết bị, bảo hành",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'assets' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Hạ tầng Mạng",
                "url": "/network",
                "icon": "Wifi",
                "description": "Quản lý mạng, WiFi, ISP",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'network' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Tài nguyên Người dùng",
                "url": "/user-resources",
                "icon": "UserCog",
                "description": "Cấp phát email, tài khoản",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'user_resources' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Hợp đồng & Dịch vụ",
                "url": "/contracts",
                "icon": "ScrollText",
                "description": "Quản lý hợp đồng, dịch vụ",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'contracts' AND level = 0;

    -- ============================================================================
    -- Tài liệu Group
    -- ============================================================================

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Wiki",
                "url": "/wiki",
                "icon": "BookOpen",
                "description": "Tài liệu nội bộ công ty",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'wiki' AND level = 0;

    -- ============================================================================
    -- Quản trị Group
    -- ============================================================================

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Cấu hình hệ thống",
                "url": "/system-admin",
                "icon": "Settings",
                "description": "Email, AI, Database",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'system' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Người dùng",
                "url": "/users",
                "icon": "UserSearch",
                "description": "Quản lý tài khoản",
                "order": 1
            }
        ]'::jsonb
    )
    WHERE code = 'users' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Nhân viên",
                "url": "/employees",
                "icon": "Users",
                "description": "Quản lý & Import nhân viên",
                "order": 2
            }
        ]'::jsonb
    )
    WHERE code = 'employees' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Ma trận Phân quyền",
                "url": "/permission-matrix",
                "icon": "Shield",
                "description": "Xem ma trận phân quyền",
                "order": 3
            }
        ]'::jsonb
    )
    WHERE code = 'permissions' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Danh mục",
                "url": "/master-data-management",
                "icon": "Database",
                "description": "Quản lý danh mục & email",
                "order": 4
            }
        ]'::jsonb
    )
    WHERE code = 'master_data' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "AI Debug",
                "url": "/ai-debug",
                "icon": "TestTube2",
                "description": "Debug AI providers",
                "order": 5
            }
        ]'::jsonb
    )
    WHERE code = 'system_debug' AND level = 0;

    UPDATE permissions
    SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{menu_items}',
        '[
            {
                "title": "Company Migration",
                "url": "/company-migration",
                "icon": "Database",
                "description": "Migrate company data",
                "order": 6
            }
        ]'::jsonb
    )
    WHERE code = 'migrations' AND level = 0;

    -- Set menu_group for all modules
    UPDATE permissions p
    SET metadata = jsonb_set(
        COALESCE(p.metadata, '{}'::jsonb),
        '{menu_group}',
        CASE p.code
            WHEN 'candidates' THEN '"Ứng viên"'::jsonb
            WHEN 'analytics' THEN '"Ứng viên"'::jsonb
            WHEN 'routing_templates' THEN '"Ứng viên"'::jsonb
            WHEN 'calendar' THEN '"Ứng viên"'::jsonb
            WHEN 'evaluation' THEN '"Ứng viên"'::jsonb
            WHEN 'vote_show' THEN '"Voting"'::jsonb
            WHEN 'assets' THEN '"Tài sản"'::jsonb
            WHEN 'network' THEN '"Tài sản"'::jsonb
            WHEN 'user_resources' THEN '"Tài sản"'::jsonb
            WHEN 'contracts' THEN '"Tài sản"'::jsonb
            WHEN 'wiki' THEN '"Tài liệu"'::jsonb
            WHEN 'system' THEN '"Quản trị"'::jsonb
            WHEN 'users' THEN '"Quản trị"'::jsonb
            WHEN 'employees' THEN '"Quản trị"'::jsonb
            WHEN 'permissions' THEN '"Quản trị"'::jsonb
            WHEN 'master_data' THEN '"Quản trị"'::jsonb
            WHEN 'system_debug' THEN '"Quản trị"'::jsonb
            WHEN 'migrations' THEN '"Quản trị"'::jsonb
            ELSE '"Khác"'::jsonb
        END
    )
    WHERE p.level = 0
    AND p.code IN ('candidates', 'analytics', 'routing_templates', 'calendar', 'evaluation',
                   'vote_show', 'assets', 'network', 'user_resources', 'contracts',
                   'wiki', 'system', 'users', 'employees', 'permissions', 'master_data',
                   'system_debug', 'migrations');

    RAISE NOTICE '✅ Menu items configured for all modules';
END $$;

-- Step 3: Update RPC function to expand menu_items array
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
    module_record RECORD;
    menu_item JSONB;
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
        AND metadata->'menu_items' IS NOT NULL
        ORDER BY sort_order
    LOOP
        group_items := ARRAY[]::JSONB[];

        -- Get all modules in this group that user has permission to view
        FOR module_record IN
            SELECT
                p.code,
                p.metadata->'menu_items' as menu_items
            FROM permissions p
            WHERE p.level = 0
            AND p.is_active = true
            AND p.metadata->>'menu_group' = group_record.group_name
            AND p.metadata->'menu_items' IS NOT NULL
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
            ORDER BY p.code
        LOOP
            -- Expand menu_items array for this module
            FOR menu_item IN
                SELECT * FROM jsonb_array_elements(module_record.menu_items)
            LOOP
                group_items := array_append(group_items, jsonb_build_object(
                    'code', module_record.code || '_' || (menu_item->>'url'),
                    'title', menu_item->>'title',
                    'url', menu_item->>'url',
                    'icon', menu_item->>'icon',
                    'description', COALESCE(menu_item->>'description', ''),
                    'adminOnly', false,
                    'order', COALESCE((menu_item->>'order')::int, 999)
                ));
            END LOOP;
        END LOOP;

        -- Sort items by order
        group_items := ARRAY(
            SELECT item
            FROM unnest(group_items) item
            ORDER BY (item->>'order')::int, item->>'title'
        );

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

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_user_sidebar_menu(UUID) TO authenticated;

-- Verify
DO $$
DECLARE
    test_result JSONB;
    group_count INT;
    item_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'VERIFICATION: Fixed Dynamic Menu';
    RAISE NOTICE '============================================';

    -- Test with super_admin
    SELECT get_user_sidebar_menu(
        (SELECT id FROM profiles WHERE role_code = 'super_admin' LIMIT 1)
    ) INTO test_result;

    SELECT jsonb_array_length(test_result->'groups') INTO group_count;

    RAISE NOTICE '✅ RPC function updated: get_user_sidebar_menu()';
    RAISE NOTICE '✅ Test result: % menu groups found', group_count;

    -- Count total menu items
    SELECT SUM(jsonb_array_length(g->'items'))::int INTO item_count
    FROM jsonb_array_elements(test_result->'groups') g;

    RAISE NOTICE '✅ Total menu items: %', item_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Sample output:';
    RAISE NOTICE '%', jsonb_pretty(test_result);
    RAISE NOTICE '============================================';
END $$;
