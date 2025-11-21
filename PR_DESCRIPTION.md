# Pull Request: Fix Role & Permission Management

## 🎯 Tóm tắt

PR này sửa các vấn đề quan trọng trong hệ thống quản lý phân quyền:
1. **Không edit được permissions** trong trang "Roles & Permissions"
2. **Lỗi 400** khi load trang "Quản lý phân quyền nâng cao"

## 🔍 Các vấn đề đã sửa

### Vấn đề 1: Không edit được quyền trong Roles & Permissions
**Nguyên nhân:**
- Bảng `roles` thiếu cột `permissions` (JSONB)
- Code frontend cố gắng lưu permissions nhưng database không có cột này

**Giải pháp:**
- ✅ Migration `20251122000000_add_permissions_column_to_roles.sql`

### Vấn đề 2: Thiếu RPC function `get_all_user_roles()`
**Nguyên nhân:**
- Frontend gọi `supabase.rpc('get_all_user_roles')` → 400 error

**Giải pháp:**
- ✅ Migration `20251122000001_add_missing_user_roles_functions.sql`

### Vấn đề 3: Foreign key names không khớp PostgREST query
**Nguyên nhân:**
- PostgREST cần tên FK chính xác để resolve relationships

**Giải pháp:**
- ✅ Migration `20251122000002_fix_foreign_key_names.sql`

### Vấn đề 4: Các tabs khác thiếu dữ liệu
**Nguyên nhân:**
- Bảng `user_roles`, `role_groups`, `role_templates` thiếu data
- Roles không được link với role_groups

**Giải pháp:**
- ✅ Migration `20251122000003_populate_enhanced_permission_data.sql`

### Vấn đề 5: RLS policies block UPDATE
**Nguyên nhân:**
- Function `is_current_user_hr()` không nhận diện đúng admin
- RLS policies không cho phép admin UPDATE

**Giải pháp:**
- ✅ Migration `20251122000004_master_fix_permission_system.sql` (MASTER FIX)

## 📦 Files Changed

### Migrations (5 files) - Apply theo thứ tự hoặc chỉ cần apply file cuối
- `20251122000000_add_permissions_column_to_roles.sql`
- `20251122000001_add_missing_user_roles_functions.sql`
- `20251122000002_fix_foreign_key_names.sql`
- `20251122000003_populate_enhanced_permission_data.sql`
- `20251122000004_master_fix_permission_system.sql` ⭐ **MASTER FIX - Sửa tất cả**

### Documentation
- `APPLY_PERMISSIONS_MIGRATION.md`
- `FIX_ENHANCED_PERMISSIONS.md`

## ✅ Testing Checklist

Sau khi apply migrations:

### Trang "Quản lý phân quyền"
- [ ] TAB "Người dùng" - Xem danh sách users, đổi role
- [ ] TAB "Roles & Permissions" - Click "Chỉnh sửa quyền", toggle permissions, Lưu thành công

### Trang "Quản lý phân quyền nâng cao"
- [ ] TAB "Người dùng" - Xem users với multiple roles
- [ ] TAB "Roles & Quyền" - Xem roles với nhóm
- [ ] TAB "Nhóm quyền" - Xem 4 nhóm (Quản trị, Nhân sự, Ứng viên, Khách)
- [ ] TAB "Templates" - Xem templates, apply cho user

## ⚠️ LƯU Ý QUAN TRỌNG
Sau khi merge, apply migration `20251122000004_master_fix_permission_system.sql` vào database!
Đây là Master Fix, sửa tất cả vấn đề trong 1 lần.
