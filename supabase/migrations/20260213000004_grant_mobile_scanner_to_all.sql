-- Migration to grant 'mobile_scanner' permissions to ALL users (via roles)
-- Robust version to handle existing paths/codes

DO $$
DECLARE
    module_name TEXT := 'mobile_scanner';
    module_label TEXT := 'Mobile Scanner';
    module_id UUID;
    permission_count INT := 0;
    v_id UUID;
BEGIN
    -- 1. Ensure Module Exists (Level 0)
    -- Check by path first
    SELECT id INTO module_id FROM permissions WHERE path = module_name LIMIT 1;
    
    IF module_id IS NOT NULL THEN
        UPDATE permissions 
        SET name = module_label, 
            metadata = jsonb_build_object('ui_label', module_label, 'ui_order', 90),
            is_active = true
        WHERE id = module_id;
    ELSE
        INSERT INTO permissions (
            code, name, path, module, level, parent_id, is_active, metadata
        )
        VALUES (
            module_name,
            module_label,
            module_name,
            module_name,
            0,
            NULL,
            true,
            jsonb_build_object('ui_label', module_label, 'ui_order', 90)
        )
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            is_active = true
        RETURNING id INTO module_id;
    END IF;

    -- Fallback ID check (if INSERT ON CONFLICT ignored and RETURNING was null)
    IF module_id IS NULL THEN
        SELECT id INTO module_id FROM permissions WHERE code = module_name;
    END IF;

    -- 2. Ensure Actions Exist (Level 1)
    
    -- Helper Logic: Update by Path if exists, else Insert (ignoring code conflict by alignment or update)
    
    -- VIEW
    v_id := NULL;
    SELECT id INTO v_id FROM permissions WHERE path = 'mobile_scanner.view' LIMIT 1;
    IF v_id IS NOT NULL THEN
        UPDATE permissions SET 
            module = module_name, parent_id = module_id, is_active = true,
            metadata = jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
        WHERE id = v_id;
    ELSE
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES ('mobile_scanner_view', 'Xem Phiếu', 'mobile_scanner.view', module_name, 1, module_id, true, jsonb_build_object('ui_label', 'Xem', 'ui_order', 1))
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            parent_id = module_id,
            metadata = EXCLUDED.metadata;
    END IF;

    -- ADD
    v_id := NULL;
    SELECT id INTO v_id FROM permissions WHERE path = 'mobile_scanner.add' LIMIT 1;
    IF v_id IS NOT NULL THEN
        UPDATE permissions SET 
            module = module_name, parent_id = module_id, is_active = true,
            metadata = jsonb_build_object('ui_label', 'Tạo', 'ui_order', 2)
        WHERE id = v_id;
    ELSE
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES ('mobile_scanner_add', 'Tạo Phiếu', 'mobile_scanner.add', module_name, 1, module_id, true, jsonb_build_object('ui_label', 'Tạo', 'ui_order', 2))
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            parent_id = module_id,
            metadata = EXCLUDED.metadata;
    END IF;

    -- EDIT
    v_id := NULL;
    SELECT id INTO v_id FROM permissions WHERE path = 'mobile_scanner.edit' LIMIT 1;
    IF v_id IS NOT NULL THEN
        UPDATE permissions SET 
            module = module_name, parent_id = module_id, is_active = true,
            metadata = jsonb_build_object('ui_label', 'Sửa', 'ui_order', 3)
        WHERE id = v_id;
    ELSE
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES ('mobile_scanner_edit', 'Sửa Phiếu', 'mobile_scanner.edit', module_name, 1, module_id, true, jsonb_build_object('ui_label', 'Sửa', 'ui_order', 3))
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            parent_id = module_id,
            metadata = EXCLUDED.metadata;
    END IF;

    -- DELETE
    v_id := NULL;
    SELECT id INTO v_id FROM permissions WHERE path = 'mobile_scanner.delete' LIMIT 1;
    IF v_id IS NOT NULL THEN
        UPDATE permissions SET 
            module = module_name, parent_id = module_id, is_active = true,
            metadata = jsonb_build_object('ui_label', 'Xóa', 'ui_order', 4)
        WHERE id = v_id;
    ELSE
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES ('mobile_scanner_delete', 'Xóa Phiếu', 'mobile_scanner.delete', module_name, 1, module_id, true, jsonb_build_object('ui_label', 'Xóa', 'ui_order', 4))
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            parent_id = module_id,
            metadata = EXCLUDED.metadata;
    END IF;

    -- 3. Grant ALL mobile_scanner permissions to ALL roles
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT r.id, p.id, true
    FROM roles r
    CROSS JOIN permissions p
    WHERE p.module = module_name
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    GET DIAGNOSTICS permission_count = ROW_COUNT;
    
    RAISE NOTICE '✅ Granted mobile_scanner permissions to roles (New grants: %)', permission_count;

END $$;
