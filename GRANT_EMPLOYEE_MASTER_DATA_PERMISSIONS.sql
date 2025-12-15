-- Grant permissions for employees and master_data resources
-- Purpose: Fix "Bạn không có quyền truy cập" error for /employees and /master-data-management routes

-- Step 1: Create permissions if they don't exist (correct schema: code, name, description, module)
INSERT INTO permissions (code, name, description, module, is_active)
VALUES 
  ('employees.view', 'Xem danh sách nhân viên', 'Quyền xem danh sách và thông tin nhân viên', 'hr', true),
  ('employees.create', 'Tạo nhân viên mới', 'Quyền tạo hồ sơ nhân viên mới', 'hr', true),
  ('employees.edit', 'Chỉnh sửa thông tin nhân viên', 'Quyền cập nhật thông tin nhân viên', 'hr', true),
  ('employees.delete', 'Xóa nhân viên', 'Quyền xóa hồ sơ nhân viên', 'hr', true),
  ('master_data.view', 'Xem dữ liệu master', 'Quyền xem dữ liệu master (phòng ban, chức vụ, địa điểm...)', 'hr', true),
  ('master_data.create', 'Tạo dữ liệu master', 'Quyền tạo dữ liệu master mới', 'hr', true),
  ('master_data.edit', 'Chỉnh sửa dữ liệu master', 'Quyền cập nhật dữ liệu master', 'hr', true),
  ('master_data.delete', 'Xóa dữ liệu master', 'Quyền xóa dữ liệu master', 'hr', true)
ON CONFLICT (code) DO NOTHING;

-- Step 2: Grant ALL employee and master_data permissions to ALL existing users
-- This is a quick fix for production - you can restrict this later
INSERT INTO user_permissions (user_id, permission_id, granted)
SELECT 
  p_user.id as user_id,
  perm.id as permission_id,
  true as granted
FROM 
  profiles p_user
CROSS JOIN 
  permissions perm
WHERE 
  perm.code LIKE 'employees.%' OR perm.code LIKE 'master_data.%'
  AND NOT EXISTS (
    SELECT 1 
    FROM user_permissions up 
    WHERE up.user_id = p_user.id AND up.permission_id = perm.id
  );

-- Step 3: Verify permissions were granted
SELECT 
  p_user.email,
  perm.code as permission_code,
  perm.name as permission_name,
  perm.module,
  up.granted
FROM 
  profiles p_user
JOIN 
  user_permissions up ON up.user_id = p_user.id
JOIN 
  permissions perm ON perm.id = up.permission_id
WHERE 
  perm.code LIKE 'employees.%' OR perm.code LIKE 'master_data.%'
ORDER BY 
  p_user.email, perm.module, perm.code;
