# 🔧 Fix "Không thể tải danh sách quyền cá nhân" Error

## 📋 Vấn đề

Khi vào **Quản lý người dùng** → Click **Edit** user → **Phân quyền cá nhân**, gặp lỗi:

```
❌ Lỗi: Không thể tải danh sách quyền cá nhân
```

## 🔍 Nguyên nhân

RPC functions `get_user_permission_overrides` và `get_all_permissions_list` chưa được tạo trong database.

## ✅ Giải pháp - Chạy 1 SQL Script

### Bước 1: Chạy SQL Script

**Vào Supabase Dashboard → SQL Editor**

Copy toàn bộ nội dung file **`FIX_USER_PERMISSION_RPCS.sql`** và chạy.

Script này sẽ:
1. ✅ Tạo bảng `user_permissions` (nếu chưa có)
2. ✅ Tạo RPC function `get_user_permission_overrides()`
3. ✅ Tạo RPC function `get_all_permissions_list()`
4. ✅ Tạo RPC function `grant_user_permission()`
5. ✅ Tạo RPC function `remove_user_permission_override()`
6. ✅ Thiết lập RLS policies cho bảng user_permissions
7. ✅ Grant quyền execute cho authenticated users

### Bước 2: Test

1. Reload trang
2. Vào **Quản lý người dùng**
3. Click **Edit** bất kỳ user nào
4. Click tab **Phân quyền cá nhân**
5. Không còn lỗi, thấy 2 tabs:
   - **Quyền hiện tại** - Danh sách quyền cá nhân đã cấp
   - **Thêm quyền mới** - Form cấp quyền mới

## 🎯 Chức năng sau khi fix

### Tab "Quyền hiện tại"
Hiển thị danh sách các quyền cá nhân đã cấp cho user:
- Permission name & code
- Module
- Trạng thái (Được cấp / Bị thu hồi / Hết hạn)
- Người cấp
- Ngày cấp
- Ngày hết hạn
- Lý do
- Nút xóa override

### Tab "Thêm quyền mới"
Form cấp quyền mới:
- **Tìm kiếm permission** - Search by name or code
- **Lọc theo module** - Filter by module
- **Chọn permission** - Select dropdown với tất cả permissions
- **Cấp/Thu hồi** - Toggle grant or revoke
- **Lý do** - Optional reason
- **Thời hạn** - Optional expiry in days

## 📊 RPC Functions Created

| Function | Parameters | Returns | Purpose |
|----------|-----------|---------|---------|
| `get_user_permission_overrides` | `p_user_id UUID` | Table of permission overrides | Load user's individual permissions |
| `get_all_permissions_list` | None | Table of all active permissions | Load permission list for dropdown |
| `grant_user_permission` | `p_user_id, p_permission_code, p_granted, p_reason, p_expires_at` | success/message | Grant or revoke permission |
| `remove_user_permission_override` | `p_user_id, p_permission_code` | success/message | Remove permission override |

## 🔒 Security

- RLS enabled on `user_permissions` table
- Users can view their own permissions
- Only `super_admin` can manage user permissions
- All functions use `SECURITY DEFINER` with proper `search_path`

## ⚠️ Notes

- Quyền cá nhân **ghi đè** quyền từ role
- Nếu user có role-based permission nhưng bị thu hồi ở user level → user không có quyền
- Nếu user không có role-based permission nhưng được cấp ở user level → user có quyền
- Quyền có thể có thời hạn (expires_at)
- Hết hạn thì quyền tự động vô hiệu

## 📞 Troubleshooting

### Vẫn gặp lỗi sau khi chạy script

**1. Verify functions exist**:
```sql
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name LIKE '%permission%'
ORDER BY routine_name;
```

Phải thấy:
- `get_all_permissions_list`
- `get_user_permission_overrides`
- `grant_user_permission`
- `remove_user_permission_override`

**2. Test functions manually**:
```sql
-- Test get_all_permissions_list
SELECT COUNT(*) FROM get_all_permissions_list();

-- Test get_user_permission_overrides (replace with your user_id)
SELECT * FROM get_user_permission_overrides('your-user-id-here');
```

**3. Check permissions table**:
```sql
SELECT COUNT(*) FROM user_permissions;
```

### Không thấy permissions dropdown

Nghĩa là `get_all_permissions_list()` trả về rỗng.

```sql
-- Check permissions table
SELECT COUNT(*) FROM permissions WHERE is_active = true;
```

Nếu = 0 → Chạy migration tạo permissions trước.

---

**Ready!** 🚀 Chạy `FIX_USER_PERMISSION_RPCS.sql` là xong.
