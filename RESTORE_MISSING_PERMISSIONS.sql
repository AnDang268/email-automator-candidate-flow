-- ===========================================================================
-- 🔧 RESTORE MISSING PERMISSIONS (Mobile Scanner & Inventory Report)
-- ===========================================================================

-- 1. FIX INVENTORY REPORT METADATA (Make it visible in Sidebar)
-- Ensure module column is set for inventory_report just in case
UPDATE permissions
SET metadata = '{
    "menu_url": "/warehouse-report",
    "ui_label": "Báo cáo Kiểm Kho",
    "ui_order": 99,
    "menu_icon": "ClipboardList",
    "menu_group": "Tiện ích",
    "menu_items": [
        {
            "url": "/warehouse-report",
            "icon": "ClipboardList",
            "order": 1,
            "title": "Báo cáo Kiểm Kho",
            "description": "Xem báo cáo kiểm kê kho"
        }
    ],
    "description": "Module: Warehouse Check Report"
}'::jsonb,
module = 'reports' -- Ensure module is set
WHERE code = 'inventory_report' AND level = 0;

-- 2. RESTORE MOBILE SCANNER (Robust Upsert)
DO $do$
DECLARE
    v_mobile_id UUID;
    v_exist_id UUID;
BEGIN
    -- 2.1 Parent (Level 0)
    SELECT id INTO v_mobile_id FROM permissions WHERE code = 'mobile_scanner' AND level = 0;

    IF v_mobile_id IS NULL THEN
        INSERT INTO permissions (code, name, level, path, is_active, metadata, module)
        VALUES (
            'mobile_scanner',
            'Mobile Scanner',
            0,
            'mobile_scanner',
            true,
            '{
                "menu_url": "/mobile-ticket",
                "ui_label": "Mobile Scanner",
                "ui_order": 20,
                "menu_icon": "ScanLine",
                "menu_group": "Tiện ích",
                "menu_items": [
                    {
                        "url": "/mobile-ticket",
                        "icon": "Ticket",
                        "order": 1,
                        "title": "Phiếu Kiểm Kê (Mobile)",
                        "description": "Quản lý phiếu & Quét QR"
                    }
                ],
                "description": "Module: Mobile Scanner"
            }'::jsonb,
            'mobile_scanner'
        ) RETURNING id INTO v_mobile_id;
        
        RAISE NOTICE 'Created Mobile Scanner module with ID: %', v_mobile_id;
    ELSE
        -- Update existing Level 0
        UPDATE permissions
        SET metadata = '{
            "menu_url": "/mobile-ticket",
            "ui_label": "Mobile Scanner",
            "ui_order": 20,
            "menu_icon": "ScanLine",
            "menu_group": "Tiện ích",
            "menu_items": [
                {
                    "url": "/mobile-ticket",
                    "icon": "Ticket",
                    "order": 1,
                    "title": "Phiếu Kiểm Kê (Mobile)",
                    "description": "Quản lý phiếu & Quét QR"
                }
            ],
            "description": "Module: Mobile Scanner"
        }'::jsonb,
        module = 'mobile_scanner'
        WHERE id = v_mobile_id;
    END IF;

    -- 2.2 Sub-permissions (Check by PATH to avoid unique constraint error)
    
    -- View
    SELECT id INTO v_exist_id FROM permissions WHERE path = 'mobile_scanner.view';
    IF v_exist_id IS NOT NULL THEN
        UPDATE permissions SET parent_id = v_mobile_id, module = 'mobile_scanner', is_active = true, level = 1 WHERE id = v_exist_id;
    ELSE
        INSERT INTO permissions (code, name, level, path, is_active, parent_id, metadata, module)
        VALUES ('mobile_scanner_view', 'Xem Mobile Scanner', 1, 'mobile_scanner.view', true, v_mobile_id, '{}'::jsonb, 'mobile_scanner');
    END IF;

    -- Add
    SELECT id INTO v_exist_id FROM permissions WHERE path = 'mobile_scanner.add';
    IF v_exist_id IS NOT NULL THEN
        UPDATE permissions SET parent_id = v_mobile_id, module = 'mobile_scanner', is_active = true, level = 1 WHERE id = v_exist_id;
    ELSE
        INSERT INTO permissions (code, name, level, path, is_active, parent_id, metadata, module)
        VALUES ('mobile_scanner_add', 'Tạo Phiếu / Quét QR', 1, 'mobile_scanner.add', true, v_mobile_id, '{}'::jsonb, 'mobile_scanner');
    END IF;
    
    -- Edit
    SELECT id INTO v_exist_id FROM permissions WHERE path = 'mobile_scanner.edit';
    IF v_exist_id IS NOT NULL THEN
        UPDATE permissions SET parent_id = v_mobile_id, module = 'mobile_scanner', is_active = true, level = 1 WHERE id = v_exist_id;
    ELSE
        INSERT INTO permissions (code, name, level, path, is_active, parent_id, metadata, module)
        VALUES ('mobile_scanner_edit', 'Chỉnh sửa Phiếu', 1, 'mobile_scanner.edit', true, v_mobile_id, '{}'::jsonb, 'mobile_scanner');
    END IF;

    -- Delete
    SELECT id INTO v_exist_id FROM permissions WHERE path = 'mobile_scanner.delete';
    IF v_exist_id IS NOT NULL THEN
        UPDATE permissions SET parent_id = v_mobile_id, module = 'mobile_scanner', is_active = true, level = 1 WHERE id = v_exist_id;
    ELSE
        INSERT INTO permissions (code, name, level, path, is_active, parent_id, metadata, module)
        VALUES ('mobile_scanner_delete', 'Xóa Phiếu', 1, 'mobile_scanner.delete', true, v_mobile_id, '{}'::jsonb, 'mobile_scanner');
    END IF;

END $do$;

-- 3. ASSIGN TO SUPER ADMIN (Ensure access)
DO $do$
DECLARE
    v_role_id UUID;
    v_perm_ids UUID[];
BEGIN
    SELECT id INTO v_role_id FROM roles WHERE code = 'super_admin';

    IF v_role_id IS NOT NULL THEN
        -- Get all IDs for inventory_report and mobile_scanner (and children)
        SELECT array_agg(id) INTO v_perm_ids
        FROM permissions
        WHERE code LIKE 'inventory_report%' OR code LIKE 'mobile_scanner%';

        -- Insert if not exists
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT v_role_id, unnest(v_perm_ids)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
        
        RAISE NOTICE 'Assigned permissions to Super Admin';
    END IF;
END $do$;
