# Hướng dẫn Apply Migration: Thêm cột Permissions vào bảng Roles

## 🎯 Vấn đề

Chức năng "Chỉnh sửa quyền" trong trang **Quản lý Roles & Permissions** không hoạt động vì bảng `roles` trong database **thiếu cột `permissions`** (kiểu JSONB).

Code trong `PermissionManagement.tsx` đang cố gắng lưu permissions vào bảng roles, nhưng cột này không tồn tại, dẫn đến lỗi khi save.

## ✅ Giải pháp

Migration file đã được tạo: `supabase/migrations/20251122000000_add_permissions_column_to_roles.sql`

Migration này sẽ:
1. Thêm cột `permissions` (JSONB) vào bảng `roles`
2. Khởi tạo permissions mặc định cho các roles hiện có (super_admin, hr_admin, hr_staff, user, vote_admin)
3. Tạo index GIN cho cột permissions để tìm kiếm nhanh hơn

## 🚀 Cách Apply Migration

### **Phương án 1: Sử dụng Supabase Dashboard (Khuyến nghị)**

1. Truy cập Supabase Dashboard SQL Editor:
   - URL: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new

2. Mở file migration:
   - File: `supabase/migrations/20251122000000_add_permissions_column_to_roles.sql`

3. Copy toàn bộ nội dung SQL

4. Paste vào SQL Editor trong Supabase Dashboard

5. Click nút **"Run"** để thực thi migration

6. Kiểm tra output - bạn sẽ thấy:
   ```
   ✅ Added permissions column to roles table
   ✅ Migration completed successfully!
   📊 Roles with permissions: X
   ```

### **Phương án 2: Sử dụng Supabase CLI**

Nếu bạn đã cài đặt Supabase CLI và đã link với project:

```bash
npx supabase db push --linked
```

Lệnh này sẽ tự động apply tất cả migrations chưa được apply.

### **Phương án 3: Sử dụng psql (Nếu có direct access)**

Nếu bạn có direct database access:

```bash
psql "postgresql://postgres:[PASSWORD]@db.gfsokdunlgahmjdarwaf.supabase.co:5432/postgres" \
  -f supabase/migrations/20251122000000_add_permissions_column_to_roles.sql
```

## ✨ Sau khi Apply Migration

1. **Refresh trang** Quản lý Roles & Permissions trong ứng dụng

2. **Test chức năng**:
   - Vào tab "⚙️ Roles & Permissions"
   - Click nút "Chỉnh sửa quyền" bên cạnh một role bất kỳ
   - Dialog sẽ hiển thị với tất cả permissions có thể chỉnh sửa
   - Bật/tắt các quyền (view, add, edit, delete) cho các resources khác nhau
   - Click "Lưu" để lưu thay đổi
   - Kiểm tra trong database xem permissions đã được update chưa

3. **Verify trong Database**:
   ```sql
   -- Kiểm tra cột permissions đã tồn tại
   SELECT column_name, data_type
   FROM information_schema.columns
   WHERE table_name = 'roles' AND column_name = 'permissions';

   -- Xem permissions của các roles
   SELECT code, role_name, permissions
   FROM roles
   ORDER BY code;
   ```

## 📋 Cấu trúc Permissions

Permissions được lưu dưới dạng JSONB với cấu trúc:

```json
{
  "candidates": {
    "view": true,
    "add": true,
    "edit": true,
    "delete": false
  },
  "applications": {
    "view": true,
    "add": true,
    "edit": true,
    "delete": false
  },
  "users": {
    "view": true,
    "add": false,
    "edit": true,
    "delete": false
  },
  ...
}
```

Mỗi resource có 4 loại permission:
- **view**: Xem dữ liệu
- **add**: Thêm mới
- **edit**: Chỉnh sửa
- **delete**: Xóa

## 🔍 Troubleshooting

### Lỗi: "column permissions already exists"
- Migration đã được apply trước đó
- Kiểm tra: `SELECT * FROM roles LIMIT 1;` xem có cột permissions chưa

### Lỗi: "permission denied"
- Đảm bảo bạn đang dùng service_role key hoặc có quyền admin
- Check RLS policies trên bảng roles

### UI vẫn không hoạt động sau khi apply migration
- Clear browser cache và refresh trang
- Check browser console để xem có lỗi JavaScript không
- Verify user hiện tại có role là `super_admin` hoặc `hr_admin` (chỉ admin mới được edit permissions)

## 📞 Hỗ trợ

Nếu gặp vấn đề, kiểm tra:
1. Database logs trong Supabase Dashboard
2. Browser console logs
3. Network tab để xem API requests/responses
