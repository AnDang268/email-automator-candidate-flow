-- ===========================================================================
-- 🛠️ ENSURE MOBILE SCANNER PARENT PERMISSION
-- ===========================================================================
-- This script ensures the parent 'mobile_scanner' module exists level 0 permission.
-- This is required for it to show up in the Permission Management UI.
-- ===========================================================================

-- 1. Insert Level 0 Module Permission if not exists
INSERT INTO permissions (code, name, path, module, description, level, is_active, metadata)
VALUES (
    'mobile_scanner',
    'Mobile Scanner',
    'mobile_scanner',
    'mobile_scanner',
    'Quản lý phiếu kiểm kê kho trên mobile',
    0, -- Level 0 (Module/Category)
    true,
    '{"ui_order": 90, "ui_label": "Mobile Scanner"}'::jsonb
)
ON CONFLICT (code) DO UPDATE SET
    name = 'Mobile Scanner',
    is_active = true,
    level = 0,
    metadata = '{"ui_order": 90, "ui_label": "Mobile Scanner"}'::jsonb;

-- 2. Insert Level 1 'View' Permission (Base access)
INSERT INTO permissions (code, name, path, module, description, level, is_active, metadata, parent_id)
VALUES (
    'mobile_scanner.view',
    'Xem danh sách phiếu',
    'mobile_scanner.view',
    'mobile_scanner',
    'Xem danh sách phiếu kiểm kê',
    1,
    true,
    '{"ui_order": 1, "ui_label": "Xem danh sách"}'::jsonb,
    (SELECT id FROM permissions WHERE code = 'mobile_scanner')
)
ON CONFLICT (code) DO NOTHING;

-- 3. Insert Level 2 'Add' Permission
INSERT INTO permissions (code, name, path, module, description, level, is_active, metadata, parent_id)
VALUES (
    'mobile_scanner.add',
    'Tạo phiếu mới',
    'mobile_scanner.add',
    'mobile_scanner',
    'Tạo phiếu kiểm kê mới',
    2,
    true,
    '{"ui_order": 2, "ui_label": "Tạo phiếu"}'::jsonb,
    (SELECT id FROM permissions WHERE code = 'mobile_scanner')
)
ON CONFLICT (code) DO NOTHING;

-- 4. Insert Level 2 'Edit' Permission
INSERT INTO permissions (code, name, path, module, description, level, is_active, metadata, parent_id)
VALUES (
    'mobile_scanner.edit',
    'Chỉnh sửa phiếu',
    'mobile_scanner.edit',
    'mobile_scanner',
    'Chỉnh sửa phiếu kiểm kê',
    2,
    true,
    '{"ui_order": 3, "ui_label": "Chỉnh sửa"}'::jsonb,
    (SELECT id FROM permissions WHERE code = 'mobile_scanner')
)
ON CONFLICT (code) DO NOTHING;

-- 5. Update Deletion Permission to have correct parent
UPDATE permissions
SET parent_id = (SELECT id FROM permissions WHERE code = 'mobile_scanner'),
    metadata = '{"ui_order": 4, "ui_label": "Xóa phiếu"}'::jsonb
WHERE code = 'mobile_scanner.delete';

SELECT 'Mobile Scanner permissions structure configured for UI' as result;
