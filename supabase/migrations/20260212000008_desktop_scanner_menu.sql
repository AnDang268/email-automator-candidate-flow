
-- Add Permission for Desktop Scanner Page
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'desktop_scanner') THEN
        INSERT INTO permissions (code, name, description, level, module, is_active, metadata)
        VALUES ('desktop_scanner', 'Máy Quét (PC)', 'Giao diện quét barcode trên máy tính', 0, 'desktop_scanner', true, 
        jsonb_build_object(
            'menu_group', 'Tiện ích',
            'menu_url', '/desktop-scanner',
            'menu_icon', 'Scan',
            'ui_order', 5
        ));
    END IF;
END $$;

-- Grant permission to super_admin
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT r.id, p.id, true
FROM roles r, permissions p
WHERE r.code = 'super_admin' 
AND p.code = 'desktop_scanner'
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role_id = r.id AND rp.permission_id = p.id
);
