-- =====================================================
-- MIGRATION: Reorder Sidebar Menu Items
-- Date: 2025-12-17 10:00:00
-- Description:
--   Sắp xếp lại thứ tự các modules trong sidebar
--   Thứ tự hiển thị dựa trên:
--   1. menu_group (Ứng viên, Tài sản, Quản trị)
--   2. ui_order (số thứ tự trong metadata)
-- =====================================================

BEGIN;

DO $$
BEGIN
    RAISE NOTICE '=== Reordering Sidebar Menu ===';

    -- =====================================================
    -- NHÓM: Ứng viên (group_order = 1)
    -- =====================================================

    -- Candidates - Thứ tự 1
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '1')
    WHERE code = 'candidates' AND level = 0;

    -- Analytics - Thứ tự 2
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '2')
    WHERE code = 'analytics' AND level = 0;

    -- Calendar - Thứ tự 3
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '3')
    WHERE code = 'calendar' AND level = 0;

    -- Evaluation - Thứ tự 4
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '4')
    WHERE code = 'evaluation' AND level = 0;

    -- Routing Templates - Thứ tự 5
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '5')
    WHERE code = 'routing_templates' AND level = 0;

    RAISE NOTICE '✅ Updated Ứng viên group order';

    -- =====================================================
    -- NHÓM: Tài sản (group_order = 2)
    -- =====================================================

    -- Assets - Thứ tự 1
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '1')
    WHERE code = 'assets' AND level = 0;

    -- Contracts - Thứ tự 2
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '2')
    WHERE code = 'contracts' AND level = 0;

    -- Network - Thứ tự 3
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '3')
    WHERE code = 'network' AND level = 0;

    -- User Resources - Thứ tự 4
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '4')
    WHERE code = 'user_resources' AND level = 0;

    RAISE NOTICE '✅ Updated Tài sản group order';

    -- =====================================================
    -- NHÓM: Quản trị (group_order = 3)
    -- =====================================================

    -- Users - Thứ tự 1
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '1')
    WHERE code = 'users' AND level = 0;

    -- Nhân viên (Employees) - Thứ tự 2
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '2')
    WHERE code = 'employees' AND level = 0;

    -- Master Data - Thứ tự 3
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '3')
    WHERE code = 'master_data' AND level = 0;

    -- System - Thứ tự 4
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '4')
    WHERE code = 'system' AND level = 0;

    -- Company Wiki - Thứ tự 5
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{ui_order}', '5')
    WHERE code = 'company_wiki' AND level = 0;

    RAISE NOTICE '✅ Updated Quản trị group order';

END $$;

-- =====================================================
-- VERIFICATION: Show new order
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== NEW SIDEBAR ORDER ===';
    RAISE NOTICE 'Run check-sidebar-order.sql to verify';
END $$;

COMMIT;
