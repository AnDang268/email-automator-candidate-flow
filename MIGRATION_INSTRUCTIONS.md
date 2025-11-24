# HƯỚNG DẪN CHẠY MIGRATIONS

## ⚠️ LỖI PHỔ BIẾN

### Lỗi 1: `\echo` syntax error
File `audit_full_permission_system.sql` **KHÔNG PHẢI LÀ MIGRATION!**
Đó là script audit có chứa `\echo` commands (lệnh psql CLI), không thể chạy như migration.

### Lỗi 2: "cannot change return type of existing function"
```
ERROR: 42P13: cannot change return type of existing function
HINT: Use DROP FUNCTION get_all_permissions_list() first.
```

**Nguyên nhân:** Function đã tồn tại với signature khác.

**Giải pháp:** Dùng `RUN_THIS_IN_SQL_EDITOR_V2.sql` thay vì V1 (đã bao gồm DROP statements)

---

## ✅ CÁC MIGRATION CẦN CHẠY

Chỉ có **3 migration files** mới cần chạy:

1. `supabase/migrations/20251124000003_create_and_grant_email_automation.sql`
   - Tạo 7 permissions email automation
   - Grant cho super_admin, hr_admin, admin

2. `supabase/migrations/20251124000004_create_dynamic_permission_structure.sql`
   - Tạo RPC `get_permission_structure()`
   - Tạo RPC `get_all_permissions_list()`
   - Cho phép UI load permission tree động từ database

3. `supabase/migrations/20251124000005_remove_jsonb_use_pure_relational.sql`
   - Chuyển sang PURE RELATIONAL architecture
   - Drop sync triggers
   - Tạo RPC `update_role_permissions()` mới
   - Tạo helper `insert_permissions_from_jsonb()`

---

## 🚀 CÁCH CHẠY MIGRATIONS

### OPTION 1: Supabase Dashboard - Single File (KHUYẾN NGHỊ) ⭐⭐⭐

**Bước 1:** Vào Supabase Dashboard
```
https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new
```

**Bước 2:** Copy toàn bộ file **`RUN_THIS_IN_SQL_EDITOR_V2.sql`** (530 dòng)

**Bước 3:** Paste vào SQL Editor và click **RUN**

**Bước 4:** Đợi kết quả (sẽ thấy 3 thông báo SUCCESS)

✅ **ƯU ĐIỂM:** Chạy 1 lần duy nhất, tự động clean up conflicts

---

### OPTION 2: Supabase Dashboard - Manual Steps

Nếu muốn chạy từng bước:

**Bước 1:** Vào Supabase Dashboard
```
https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf
```

**Bước 2:** Chọn **SQL Editor** (menu bên trái)

**Bước 3:** Chạy file cleanup trước (nếu gặp lỗi function conflict):
- Copy `FIX_FUNCTION_CONFLICT.sql` → Run

**Bước 4:** Copy và chạy lần lượt 3 files:

#### File 1: `20251124000003_create_and_grant_email_automation.sql`
- Click "New Query"
- Copy toàn bộ nội dung file
- Click "Run" (hoặc Ctrl+Enter)
- Đợi kết quả: "SUCCESS: PERMISSIONS CREATED AND GRANTED"

#### File 2: `20251124000004_create_dynamic_permission_structure.sql`
- New Query mới
- Copy toàn bộ nội dung file
- Run
- Đợi kết quả: "SUCCESS: Dynamic structure created!"

#### File 3: `20251124000005_remove_jsonb_use_pure_relational.sql`
- New Query mới
- Copy toàn bộ nội dung file
- Run
- Đợi kết quả: "✅ PURE RELATIONAL MIGRATION COMPLETE"

**Bước 4:** Verify bằng cách chạy `verify_migrations.sql`

---

### OPTION 2: Supabase CLI

**Yêu cầu:** Cần authenticate trước

```bash
# 1. Login
npx supabase login

# 2. Link project
npx supabase link --project-ref gfsokdunlgahmjdarwaf

# 3. Push migrations
npx supabase db push
```

**Lưu ý:** Nếu CLI không hoạt động, dùng Option 1 (Dashboard).

---

### OPTION 3: Direct Database Connection (Advanced)

Nếu có database password:

```bash
psql "postgresql://postgres:[PASSWORD]@db.gfsokdunlgahmjdarwaf.supabase.co:5432/postgres" \
  -f supabase/migrations/20251124000003_create_and_grant_email_automation.sql

psql "postgresql://postgres:[PASSWORD]@db.gfsokdunlgahmjdarwaf.supabase.co:5432/postgres" \
  -f supabase/migrations/20251124000004_create_dynamic_permission_structure.sql

psql "postgresql://postgres:[PASSWORD]@db.gfsokdunlgahmjdarwaf.supabase.co:5432/postgres" \
  -f supabase/migrations/20251124000005_remove_jsonb_use_pure_relational.sql
```

---

## ✅ SAU KHI CHẠY XONG

### Verify migrations thành công:

Chạy `verify_migrations.sql` trong SQL Editor:

```sql
-- 1. Check migrations applied
SELECT version, name, executed_at
FROM supabase_migrations.schema_migrations
WHERE version LIKE '202511%'
ORDER BY version DESC
LIMIT 15;

-- Expected: See versions 20251124000003, 20251124000004, 20251124000005

-- 2. Check email automation permissions created
SELECT COUNT(*) as email_auto_perms
FROM permissions
WHERE code LIKE 'email_automation%';

-- Expected: 7 permissions

-- 3. Check RPC functions exist
SELECT proname as function_name
FROM pg_proc
WHERE proname IN (
    'get_permission_structure',
    'update_role_permissions',
    'insert_permissions_from_jsonb'
)
ORDER BY proname;

-- Expected: 3 functions
```

---

## 📄 VỀ FILE `audit_full_permission_system.sql`

**ĐÂY KHÔNG PHẢI MIGRATION!**

Đây là script **kiểm tra và audit** hệ thống. Dùng khi cần debug.

**Cách dùng:**
- **Option 1:** Chạy trong **psql CLI** (có hỗ trợ `\echo`)
  ```bash
  psql <connection-string> -f audit_full_permission_system.sql
  ```

- **Option 2:** Copy vào SQL Editor, **BỎ QUA** các dòng `\echo`
  - Xóa tất cả dòng bắt đầu bằng `\echo`
  - Chỉ chạy các câu lệnh SQL thuần

**Kết quả:**
- 17 mục kiểm tra
- Phát hiện missing permissions, duplicates, schema issues

---

## 🎯 TÓM TẮT NHANH

**Câu hỏi:** "giờ cần chạy script nào?"

**Câu trả lời:**

1. **KHÔNG chạy** `audit_full_permission_system.sql` như migration

2. **CHẠY FILE NÀY:** 📄 **`RUN_THIS_IN_SQL_EDITOR_V2.sql`** ⭐

   Đây là file tổng hợp tất cả migrations + cleanup functions

3. **Cách chạy:**
   - Mở Supabase Dashboard → SQL Editor
   - Copy toàn bộ `RUN_THIS_IN_SQL_EDITOR_V2.sql`
   - Paste và click RUN
   - Done! ✅

4. **Verify:** Chạy `verify_migrations.sql`

5. **Nếu gặp lỗi "cannot change return type":**
   - Chạy `FIX_FUNCTION_CONFLICT.sql` trước
   - Sau đó chạy lại migration

---

## 📞 NẾU GẶP VẤN ĐỀ

### Lỗi: "permission denied"
→ Dùng service role key trong Dashboard

### Lỗi: "duplicate key value"
→ Migration đã chạy rồi, bỏ qua

### Lỗi: "syntax error"
→ Kiểm tra có copy đúng toàn bộ file không

### Lỗi: "function already exists"
→ Drop function trước: `DROP FUNCTION IF EXISTS <name>`

---

## 🔍 DEBUG

Nếu sau khi chạy vẫn có vấn đề:

1. Chạy `audit_full_permission_system.sql` (manual, bỏ qua `\echo`)
2. Kiểm tra Part 7: POTENTIAL ISSUES
3. Fix issues phát hiện được
