-- FIX INVENTORY REPORT PERMISSIONS
-- This script ensures the 'inventory_report' module exists and has necessary child permissions

DO $$
DECLARE
    module_id UUID;
BEGIN
    RAISE NOTICE 'Fixing Inventory Report Permissions...';

    -- 1. Ensure the Module Exists (Level 0)
    INSERT INTO permissions (code, name, description, module, path, level, is_active, metadata)
    VALUES (
        'inventory_report',
        'Báo cáo Kiểm Kho',
        'Quyền truy cập báo cáo kiểm kê kho',
        'reports',
        'inventory_report',
        0,
        true,
        '{"ui_label": "Báo cáo Kiểm Kho", "ui_order": 5}'::jsonb
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        metadata = EXCLUDED.metadata,
        is_active = true
    RETURNING id INTO module_id;

    -- Get ID if update occurred
    IF module_id IS NULL THEN
        SELECT id INTO module_id FROM permissions WHERE code = 'inventory_report';
    END IF;

    RAISE NOTICE 'Module ID: %', module_id;

    -- 2. Ensure Child Permissions Exist (Level 1)
    -- View
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active)
    VALUES (
        'inventory_report_view',
        'Xem Báo Cáo',
        'Xem báo cáo kiểm kho',
        'reports',
        'inventory_report.view',
        1,
        module_id,
        true
    )
    ON CONFLICT (code) DO UPDATE SET parent_id = module_id, is_active = true;

    -- Export
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active)
    VALUES (
        'inventory_report_export',
        'Xuất Excel',
        'Xuất báo cáo kiểm kho',
        'reports',
        'inventory_report.export',
        1,
        module_id,
        true
    )
    ON CONFLICT (code) DO UPDATE SET parent_id = module_id, is_active = true;

    RAISE NOTICE 'Fixed child permissions for inventory_report';

END $$;
