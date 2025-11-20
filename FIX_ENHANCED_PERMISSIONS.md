# Sửa lỗi Quản lý phân quyền nâng cao

## 🎯 Các vấn đề đã phát hiện

Trang **Quản lý phân quyền nâng cao** (EnhancedPermissionManagement) gặp 2 lỗi 400:

### 1. **Thiếu RPC function `get_all_user_roles`**
```
Error: gfsokdunlgahmjdarwaf.supabase.co/rest/v1/rpc/get_all_user_roles
Status: 400 Bad Request
```

**Nguyên nhân:**
- Migration `20250817000004_enhanced_permission_system.sql` tạo bảng `user_roles` và `role_groups`
- NHƯNG không tạo function `get_all_user_roles()` mà frontend đang gọi
- Function này chỉ có trong migration archive (đã không được apply)

### 2. **Foreign key names không khớp**
```
Error: .../user_roles?select=...roles!user_roles_role_code_fkey(name)...
Status: 400 Bad Request
```

**Nguyên nhân:**
- PostgREST (Supabase REST API) cần foreign key có tên chính xác để resolve relationships
- Frontend query sử dụng:
  - `roles!user_roles_role_code_fkey` (join từ user_roles đến roles)
  - `role_groups!roles_role_group_id_fkey` (join từ roles đến role_groups)
- Nếu tên foreign key không khớp, query fail với 400 error

## ✅ Giải pháp

Đã tạo 2 migrations để fix các vấn đề:

### Migration 1: `20251122000001_add_missing_user_roles_functions.sql`

**Chức năng:**
1. ✅ Tạo RPC function `get_all_user_roles()` - trả về tất cả user roles với thông tin chi tiết
2. ✅ Tạo helper function `get_user_roles(user_id)` - lấy roles của 1 user cụ thể
3. ✅ Verify và tạo các foreign key constraints nếu thiếu
4. ✅ Xử lý error gracefully (không crash nếu bảng chưa tồn tại)

**Lợi ích:**
- Frontend có thể gọi `supabase.rpc('get_all_user_roles')` thành công
- Trả về dữ liệu với structure:
  ```typescript
  {
    user_id: uuid,
    user_email: string,
    user_name: string,
    role_code: string,
    role_name: string,
    role_group_name: string,
    is_primary: boolean,
    is_active: boolean
  }
  ```

### Migration 2: `20251122000002_fix_foreign_key_names.sql`

**Chức năng:**
1. ✅ Đổi tên hoặc tạo mới foreign key `user_roles_role_code_fkey`
   - Từ: `user_roles.role_code` → `roles.code`

2. ✅ Đổi tên hoặc tạo mới foreign key `user_roles_user_id_fkey`
   - Từ: `user_roles.user_id` → `auth.users.id`

3. ✅ Đổi tên hoặc tạo mới foreign key `roles_role_group_id_fkey`
   - Từ: `roles.role_group_id` → `role_groups.id`

4. ✅ Verify và log tất cả foreign key names để debug

**Lợi ích:**
- PostgREST có thể resolve relationships chính xác
- Frontend queries với join notation (`roles!fkey_name`) hoạt động
- Không cần thay đổi code frontend

## 🚀 Cách Apply Migrations

### **Phương án 1: Supabase Dashboard (Khuyến nghị)**

1. Truy cập SQL Editor:
   ```
   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new
   ```

2. **Apply Migration 1:**
   - Mở file: `supabase/migrations/20251122000001_add_missing_user_roles_functions.sql`
   - Copy toàn bộ SQL
   - Paste vào SQL Editor
   - Click **"Run"**
   - Xem output logs để verify

3. **Apply Migration 2:**
   - Mở file: `supabase/migrations/20251122000002_fix_foreign_key_names.sql`
   - Copy toàn bộ SQL
   - Paste vào SQL Editor
   - Click **"Run"**
   - Xem output logs để verify

### **Phương án 2: Supabase CLI**

```bash
npx supabase db push --linked
```

Lệnh này sẽ tự động apply tất cả migrations pending.

## ✨ Sau khi Apply Migrations

### 1. **Verify trong Database**

Chạy các query sau trong SQL Editor để kiểm tra:

```sql
-- Kiểm tra function get_all_user_roles có tồn tại không
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name = 'get_all_user_roles';

-- Kiểm tra foreign keys
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name IN ('user_roles', 'roles')
ORDER BY tc.table_name, tc.constraint_name;

-- Test function
SELECT * FROM get_all_user_roles();
```

### 2. **Test trong Frontend**

1. Refresh trang **Quản lý phân quyền nâng cao**
2. Mở Browser DevTools → Console
3. Kiểm tra không còn lỗi 400
4. Verify data load thành công:
   - Tab "Người dùng" hiển thị danh sách users với roles
   - Tab "Roles & Quyền" hiển thị tất cả roles
   - Tab "Nhóm quyền" hiển thị role groups
   - Tab "Templates" hiển thị role templates

### 3. **Test các chức năng**

- ✅ Xem danh sách users và roles của họ
- ✅ Thêm role cho user
- ✅ Xóa role khỏi user
- ✅ Copy roles giữa các users
- ✅ Apply template cho user
- ✅ Chỉnh sửa permissions (nếu có quyền admin)

## 🔍 Troubleshooting

### Lỗi: "function get_all_user_roles() does not exist"

**Giải pháp:**
- Verify migration 1 đã được apply chưa
- Check function trong database:
  ```sql
  \df get_all_user_roles
  ```

### Lỗi 400 vẫn còn sau khi apply migrations

**Nguyên nhân có thể:**
1. Foreign key names vẫn chưa đúng
2. Bảng `user_roles` hoặc `role_groups` chưa được tạo

**Giải pháp:**
- Verify bảng tồn tại:
  ```sql
  SELECT table_name
  FROM information_schema.tables
  WHERE table_name IN ('user_roles', 'role_groups', 'roles');
  ```
- Check foreign keys (xem query ở phần Verify)

### Data không hiển thị sau khi fix

**Nguyên nhân:**
- Bảng `user_roles` có thể còn trống
- User hiện tại chưa có roles trong hệ thống mới

**Giải pháp:**
- Migrate data từ `profiles.role_code` sang `user_roles`:
  ```sql
  INSERT INTO user_roles (user_id, role_code, is_primary, is_active)
  SELECT id, role_code, true, is_active
  FROM profiles
  WHERE role_code IS NOT NULL
  ON CONFLICT (user_id, role_code) DO NOTHING;
  ```

### RLS Policies block access

**Giải pháp:**
- Verify user hiện tại có role `super_admin`, `admin`, hoặc `hr_admin`
- Check RLS policies:
  ```sql
  SELECT * FROM pg_policies
  WHERE tablename IN ('user_roles', 'role_groups');
  ```

## 📊 Cấu trúc Database

### Bảng `user_roles`

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | FK → auth.users(id) |
| role_code | text | FK → roles(code) |
| role_group_id | uuid | FK → role_groups(id) |
| is_primary | boolean | Role chính của user |
| is_active | boolean | Role có active không |
| granted_at | timestamptz | Thời gian cấp role |
| expires_at | timestamptz | Thời gian hết hạn (optional) |
| notes | text | Ghi chú |

### Bảng `role_groups`

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| name | text | Tên nhóm (unique) |
| description | text | Mô tả |
| color | text | Màu sắc (hex) |
| icon | text | Icon name |
| is_system | boolean | Nhóm hệ thống (không xóa được) |

### Function `get_all_user_roles()`

Returns tất cả active user roles với thông tin:
- User email, name
- Role code, name
- Role group name
- Primary status
- Active status

## 📞 Hỗ trợ

Nếu gặp vấn đề, check:
1. Supabase Dashboard → Logs
2. Browser Console logs
3. Network tab (xem request/response chi tiết)
4. Database schema (verify tables, functions, foreign keys exist)
