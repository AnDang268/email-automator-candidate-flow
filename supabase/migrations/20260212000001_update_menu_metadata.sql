DO $$
BEGIN
    -- 1. Configure "bulk_printing" menu
    -- Effectively moves the "hardcoded" menu item into the database
    UPDATE permissions
    SET metadata = jsonb_build_object(
        'menu_group', 'Tiện ích',
        'menu_url', '/bulk-printing',
        'menu_icon', 'Printer',
        'ui_label', 'Tiện ích in QR',
        'ui_order', 1
    )
    WHERE code = 'bulk_printing' AND level = 0;

    -- 2. Create "mobile_scanner" module permissions (level 0)
    -- This allows it to appear as a separate menu item
    INSERT INTO permissions (code, name, description, module, level, is_active, metadata)
    VALUES (
        'mobile_scanner', 
        'Mobile Scanner', 
        'Quét và kiểm tra QR', 
        'mobile_scanner', 
        0, 
        true,
        jsonb_build_object(
            'menu_group', 'Tiện ích',
            'menu_url', '/mobile-scanner',
            'menu_icon', 'Scan',
            'ui_label', 'Mobile Scanner',
            'ui_order', 2
        )
    ) ON CONFLICT (code) DO UPDATE SET
        metadata = EXCLUDED.metadata;

    -- 3. Grant "mobile_scanner" permissions to relevant roles
    -- Grant to super_admin
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT r.id, p.id, true
    FROM roles r, permissions p
    WHERE r.code = 'super_admin'
    AND p.code = 'mobile_scanner'
    ON CONFLICT DO NOTHING;

    -- Grant to print_staff
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT r.id, p.id, true
    FROM roles r, permissions p
    WHERE r.code = 'print_staff'
    AND p.code = 'mobile_scanner'
    ON CONFLICT DO NOTHING;

    -- Grant to hr_admin (if they need it)
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT r.id, p.id, true
    FROM roles r, permissions p
    WHERE r.code = 'hr_admin'
    AND p.code = 'mobile_scanner'
    ON CONFLICT DO NOTHING;

    RAISE NOTICE '✅ Updated sidebar menu metadata for Printing Utilities';
END $$;
