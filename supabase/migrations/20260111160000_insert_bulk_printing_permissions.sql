
-- Migration to insert 'bulk_printing' permissions into the relational 'permissions' table
-- This ensures they appear in the "Add Permission" dialog

DO $$
DECLARE
    module_name TEXT := 'bulk_printing';
    module_label TEXT := 'Tiện ích in QR'; -- UI Label for the module
    module_id UUID;
    action_name TEXT;
    action_code TEXT;
    action_path TEXT;
    action_label TEXT;
    action_order INT;
BEGIN
    -- 1. Insert Module (Level 0)
    INSERT INTO permissions (
        code,
        name,
        path,
        module,
        level,
        parent_id,
        is_active,
        metadata
    )
    VALUES (
        module_name, -- 'bulk_printing'
        module_label, -- 'Tiện ích in QR'
        module_name, -- 'bulk_printing'
        module_name, -- 'bulk_printing'
        0,
        NULL,
        true,
        jsonb_build_object(
            'ui_label', module_label,
            'ui_order', 90 -- Place it after other modules
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        is_active = true,
        metadata = EXCLUDED.metadata
    RETURNING id INTO module_id;

    -- If module already exists and wasn't updated (shouldn't happen with UPDATE), get ID
    IF module_id IS NULL THEN
        SELECT id INTO module_id
        FROM permissions
        WHERE code = module_name AND level = 0;
    END IF;

    -- 2. Insert Actions (Level 1)
    -- View
    INSERT INTO permissions (
        code, name, path, module, level, parent_id, is_active, metadata
    ) VALUES (
        'bulk_printing_view', 'Xem In Tem', 'bulk_printing.view', module_name, 1, module_id, true,
        jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
    ) ON CONFLICT (code) DO UPDATE SET parent_id = module_id;

    -- Add
    INSERT INTO permissions (
        code, name, path, module, level, parent_id, is_active, metadata
    ) VALUES (
        'bulk_printing_add', 'Thêm/Tạo Tem', 'bulk_printing.add', module_name, 1, module_id, true,
        jsonb_build_object('ui_label', 'Thêm', 'ui_order', 2)
    ) ON CONFLICT (code) DO UPDATE SET parent_id = module_id;

    -- Edit
    INSERT INTO permissions (
        code, name, path, module, level, parent_id, is_active, metadata
    ) VALUES (
        'bulk_printing_edit', 'Sửa Cấu Hình', 'bulk_printing.edit', module_name, 1, module_id, true,
        jsonb_build_object('ui_label', 'Sửa', 'ui_order', 3)
    ) ON CONFLICT (code) DO UPDATE SET parent_id = module_id;

    -- Delete
    INSERT INTO permissions (
        code, name, path, module, level, parent_id, is_active, metadata
    ) VALUES (
        'bulk_printing_delete', 'Xóa Cấu Hình', 'bulk_printing.delete', module_name, 1, module_id, true,
        jsonb_build_object('ui_label', 'Xóa', 'ui_order', 4)
    ) ON CONFLICT (code) DO UPDATE SET parent_id = module_id;

    RAISE NOTICE '✅ Added relational permissions for: %', module_name;

END $$;
