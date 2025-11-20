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

## 📦 Files Changed

### Migrations (3 files)
- `supabase/migrations/20251122000000_add_permissions_column_to_roles.sql`
- `supabase/migrations/20251122000001_add_missing_user_roles_functions.sql`
- `supabase/migrations/20251122000002_fix_foreign_key_names.sql`

## ⚠️ LƯU Ý
Sau khi merge, PHẢI apply 3 migrations vào database!
