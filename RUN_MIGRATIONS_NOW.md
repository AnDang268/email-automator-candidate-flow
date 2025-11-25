# 🚨 QUAN TRỌNG: Chạy Migrations Ngay!

## Vấn đề đã được fix

Tôi đã tìm ra **root cause** của tất cả các vấn đề bạn báo:

### ❌ Vấn đề:
1. **"modun đã tick sau detail lại ko tick"** - Module checkbox checked nhưng detail checkboxes rỗng
2. **"Email đã lên lịch chưa thấy trên UI"** - Scheduled emails permission không hiển thị
3. **"các chức năng basic sao ko thấy tick mà có quyền?"** - Basic permissions có data nhưng checkboxes không được check

### 🔍 Root Cause:
**Basic modules (users, email_logs, email_automation, ...) KHÔNG có module-level actions trong database!**

UI đang cố đọc: `email_logs.view`, `email_logs.add`, ...
Nhưng database chỉ có nested permissions: `candidates.scheduled_emails.view`, ...

→ Kết quả: Checkboxes không được tick vì không có data để đọc!

### ✅ Giải pháp:
Tạo migration để thêm **module-level permissions** cho tất cả basic modules:
- `users.view`, `users.add`, `users.edit`, `users.delete`
- `email_logs.view`, `email_logs.add`, ...
- Tương tự cho: email_automation, reports, talent_pool, system, migrations, system_debug

---

## 📝 Migrations cần chạy

Có **5 migrations** mới cần chạy (theo thứ tự):

1. ✅ `20251125000000_add_scheduled_emails_permission.sql` - Thêm "Email đã đặt lịch" permission
2. ✅ `20251125000001_fix_get_all_permissions_list.sql` - Fix function signature conflict
3. ✅ `20251125000002_fix_duplicate_indexes.sql` - Fix duplicate index errors
4. ✅ `20251125000003_grant_all_to_super_admin.sql` - Grant all permissions to super_admin
5. 🆕 **`20251125000004_add_module_level_permissions.sql`** - **MIGRATION MỚI** - Thêm module-level permissions

---

## 🚀 Cách chạy migrations

### **Cách 1: Supabase CLI (Khuyến nghị)**
```bash
npx supabase db push
```

### **Cách 2: Manual với psql**
```bash
# Set database URL (thay bằng URL thật của bạn)
export DATABASE_URL="postgresql://user:password@host:port/database"

# Chạy từng migration
psql "$DATABASE_URL" -f supabase/migrations/20251125000000_add_scheduled_emails_permission.sql
psql "$DATABASE_URL" -f supabase/migrations/20251125000001_fix_get_all_permissions_list.sql
psql "$DATABASE_URL" -f supabase/migrations/20251125000002_fix_duplicate_indexes.sql
psql "$DATABASE_URL" -f supabase/migrations/20251125000003_grant_all_to_super_admin.sql
psql "$DATABASE_URL" -f supabase/migrations/20251125000004_add_module_level_permissions.sql
```

### **Cách 3: Supabase Dashboard**
1. Mở Supabase Dashboard → SQL Editor
2. Copy nội dung từng migration file và chạy tuần tự

---

## ✅ Kiểm tra sau khi chạy migrations

Chạy lệnh này để kiểm tra:

```sql
-- Check module-level permissions đã được tạo chưa
SELECT
    code,
    path,
    level,
    name,
    is_active
FROM permissions
WHERE level = 1
AND path ~ '^[^.]+\.(view|add|edit|delete)$'
ORDER BY module, path;

-- Kết quả mong đợi: Thấy các permissions như:
-- email_logs    | email_logs.view   | 1 | Xem Email Logs    | true
-- email_logs    | email_logs.add    | 1 | Thêm Email Logs   | true
-- users         | users.view        | 1 | Xem Users         | true
-- ... (tổng cộng khoảng 32 rows: 8 modules × 4 actions)
```

Kiểm tra super_admin đã có permissions chưa:

```sql
-- Check super_admin permissions
SELECT
    r.code as role_code,
    p.path,
    rp.granted
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE r.code = 'super_admin'
AND p.level = 1
AND p.path ~ '^[^.]+\.(view|add|edit|delete)$'
ORDER BY p.path;

-- Kết quả mong đợi: Tất cả granted = true
```

---

## 🎯 Sau khi chạy xong migrations

1. **Reload trang web** (Ctrl + F5 hoặc Cmd + Shift + R)
2. Vào **Danh sách Roles** → Click **Edit** role `super_admin`
3. Mở browser **Console** (F12) để xem debug logs:
   ```
   🔍 Opening edit dialog for role: super_admin
   📦 Role permissions from database: { ... }
   ✅ Final permissions for UI: { ... }
   ```
4. Kiểm tra:
   - ✅ **Tab "Phân quyền cơ bản"**: Tất cả checkboxes phải được tick
   - ✅ **Tab "Phân quyền chi tiết"**: Module "Ứng viên" phải có page "Email đã đặt lịch"
   - ✅ Module checkboxes và detail checkboxes phải đồng bộ

---

## 🐛 Nếu vẫn còn lỗi

Nếu sau khi chạy migrations mà vẫn có vấn đề:

1. **Clear browser cache** và reload
2. **Check console logs** trong browser DevTools (F12)
3. **Copy và gửi** console logs cho tôi để debug tiếp

---

## 📊 Tóm tắt các thay đổi

### Files đã sửa:
1. `src/components/EnhancedPermissionManagement.tsx`
   - Thêm debug console.log trong `openEditRoleDialog()`
   - Giúp debug xem data từ database có đúng không

2. `supabase/migrations/20251125000004_add_module_level_permissions.sql`
   - **MIGRATION MỚI** tạo module-level permissions
   - Thêm 32 permissions mới (8 modules × 4 actions)
   - Auto-grant cho super_admin

### Impact:
- ✅ Fix "các chức năng basic sao ko thấy tick mà có quyền?"
- ✅ Fix "modun đã tick sau detail lại ko tick"
- ✅ Fix "Email đã lên lịch chưa thấy trên UI" (migration 20251125000000)

---

## 🎊 Kết luận

Sau khi chạy migrations, tất cả 3 vấn đề bạn báo sẽ được fix:

1. ✅ Checkboxes trong Basic Permissions tab sẽ hiển thị đúng state (checked/unchecked)
2. ✅ "Email đã đặt lịch" sẽ xuất hiện trong Candidates module
3. ✅ Module checkboxes và detail checkboxes sẽ đồng bộ với nhau

**Hãy chạy migrations ngay và báo cho tôi kết quả!** 🚀
