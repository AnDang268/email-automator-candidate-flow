-- ===========================================================================
-- NEW ROLE: In Barcode QR (print_staff)
-- Purpose: Dedicated role for staff who ONLY need access to printing utilities
-- ===========================================================================

DO $$
DECLARE
    role_group_id UUID;
    new_role_id UUID;
BEGIN
    -- 1. Create a "Utility" role group if not exists
    INSERT INTO role_groups (name, description, color, icon, is_system)
    VALUES ('Tiện ích', 'Nhóm quyền cho các công cụ tiện ích', '#8B5CF6', 'Wrench', false)
    ON CONFLICT DO NOTHING;

    SELECT id INTO role_group_id FROM role_groups WHERE name = 'Tiện ích';

    -- 2. Insert the new Role
    INSERT INTO roles (code, name, description, role_group_id, color, is_active)
    VALUES (
        'print_staff', 
        'In barcode QR', 
        'Nhân viên chỉ có quyền in tem và quét mã QR', 
        role_group_id, 
        '#8B5CF6', 
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        role_group_id = role_group_id;

    SELECT id INTO new_role_id FROM roles WHERE code = 'print_staff';

    -- 3. Grant basic permissions to this role
    -- Only grant 'bulk_printing' permissions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT new_role_id, id, true
    FROM permissions
    WHERE module = 'bulk_printing';

    RAISE NOTICE '✅ Created role "print_staff" and granted bulk_printing permissions';

END $$;
