# 🔧 Chạy Tất Cả Migrations - Fix 2 Vấn Đề

## 📋 Tóm tắt 2 vấn đề:

### Issue 1: "Phân quyền chi tiết theo Pages & Tabs" không load ❌
- Hiện tượng: Hiển thị "Đang tải cấu trúc phân quyền..." vĩnh viễn
- Nguyên nhân: Thiếu modules level 0, RPC trả về empty `{}`

### Issue 2: "Quyền cá nhân" không load ❌
- Hiện tượng: Lỗi "Không thể tải danh sách quyền cá nhân", RPC 400 error
- Nguyên nhân: Function không truy cập được `auth.users` schema

---

## ✅ Giải pháp: Chạy 5 migrations theo thứ tự

### Migration 1: `20251127000000_fix_permission_load_save.sql`
**Mục đích:** Tạo email_automation.scheduled permissions

### Migration 2: `20251127000001_fix_get_permission_structure.sql`
**Mục đích:** Fix RPC chỉ trả về modules có granular structure

### Migration 3: `20251127000002_fix_rpc_robust.sql`
**Mục đích:** Thêm NULL safety và error handling cho RPC

### Migration 4: `20251127000003_create_missing_level0_modules.sql` ⭐ MỚI
**Mục đích:** Tạo modules level 0 cho candidates, vote_show, email_automation

### Migration 5: `20251127000004_fix_user_permission_functions.sql` ⭐ MỚI
**Mục đích:** Fix RPC functions cho quyền cá nhân

---

## 🚀 Cách chạy:

### Option 1: Chạy tất cả migrations (RECOMMENDED)

```bash
npx supabase db push
```

Hoặc nếu có DATABASE_URL:

```bash
psql $DATABASE_URL -f supabase/migrations/20251127000000_fix_permission_load_save.sql
psql $DATABASE_URL -f supabase/migrations/20251127000001_fix_get_permission_structure.sql
psql $DATABASE_URL -f supabase/migrations/20251127000002_fix_rpc_robust.sql
psql $DATABASE_URL -f supabase/migrations/20251127000003_create_missing_level0_modules.sql
psql $DATABASE_URL -f supabase/migrations/20251127000004_fix_user_permission_functions.sql
```

### Option 2: Chạy trong Supabase Dashboard

1. Vào **SQL Editor** trong Supabase Dashboard
2. Copy paste từng migration theo thứ tự 1 → 5
3. Chạy từng migration

---

## 🧪 Verify sau khi chạy migrations:

### Test 1: Check RPC get_permission_structure

```sql
SELECT get_permission_structure();
```

**Kết quả mong đợi:** KHÔNG phải empty `{}`, phải có keys như `candidates`, `vote_show`, `email_automation`

### Test 2: Check RPC get_user_permission_overrides

```sql
SELECT * FROM get_user_permission_overrides(
    (SELECT id FROM profiles LIMIT 1)
);
```

**Kết quả mong đợi:** KHÔNG bị lỗi 400, trả về list (có thể empty nếu user chưa có overrides)

### Test 3: Check RPC get_all_permissions_list

```sql
SELECT COUNT(*) FROM get_all_permissions_list();
```

**Kết quả mong đợi:** Trả về số lượng permissions > 0

---

## 🔄 Sau khi chạy migrations - Bắt buộc:

### Bước 1: Clear browser cache
```
Ctrl + Shift + Delete
→ Xóa tất cả cached data
```

### Bước 2: Hard refresh
```
Ctrl + Shift + R
hoặc
Ctrl + F5
```

### Bước 3: Logout và Login lại
- **QUAN TRỌNG:** Frontend cache permissions khi login
- Phải logout và login lại để load permissions mới

### Bước 4: Test trong UI

**Test "Phân quyền chi tiết":**
1. Vào Users → Chọn user → Quản lý phân quyền
2. Scroll xuống section "Phân quyền chi tiết theo Pages & Tabs"
3. ✅ PHẢI hiển thị modules như: Candidates, Vote Show với checkboxes
4. ❌ KHÔNG còn "Đang tải cấu trúc phân quyền..."

**Test "Quyền cá nhân":**
1. Vào Users → Chọn user → Click icon "Quyền cá nhân" (biểu tượng người)
2. ✅ Dialog PHẢI mở được
3. ✅ KHÔNG có lỗi đỏ "Không thể tải danh sách quyền cá nhân"
4. ✅ Tab "Thêm quyền mới" phải hiển thị list permissions

---

## ❌ Nếu vẫn lỗi sau khi chạy migrations:

### Debug 1: Check xem migrations đã chạy chưa

```sql
-- Check modules level 0
SELECT code, path, level
FROM permissions
WHERE level = 0 AND code IN ('candidates', 'vote_show', 'email_automation');
```

**Phải có 3 rows!**

### Debug 2: Test RPC trực tiếp

```sql
-- Test get_permission_structure
DO $$
DECLARE
    result JSONB;
BEGIN
    SELECT get_permission_structure() INTO result;

    IF result = '{}'::jsonb THEN
        RAISE NOTICE '❌ STILL EMPTY!';
    ELSE
        RAISE NOTICE '✅ RPC returns data';
        RAISE NOTICE 'Keys: %', (SELECT array_agg(key) FROM jsonb_object_keys(result) key);
    END IF;
END $$;
```

### Debug 3: Test user permission functions

```sql
-- Test get_all_permissions_list
SELECT COUNT(*) as total_permissions FROM get_all_permissions_list();

-- Test get_user_permission_overrides
SELECT * FROM get_user_permission_overrides(
    (SELECT id FROM profiles WHERE email = 'ancicldt@gmail.com')
);
```

---

## 📊 Expected Results:

| Test | Before | After |
|------|--------|-------|
| get_permission_structure() | `{}` | `{candidates: {...}, vote_show: {...}, ...}` |
| get_user_permission_overrides() | 400 Error | Success (list or empty) |
| get_all_permissions_list() | 400 Error | Success (list of permissions) |
| UI: Phân quyền chi tiết | "Đang tải..." | Modules với checkboxes |
| UI: Quyền cá nhân | Error banner | Dialog mở được |

---

## 🎯 Summary:

**Tổng cộng:** 5 migrations cần chạy
**Thời gian:** ~1-2 phút
**Risk:** ⚠️ Low (chỉ fix functions, không thay đổi data)

**Checklist:**
- [ ] Chạy 5 migrations (npx supabase db push)
- [ ] Verify RPC không còn trả về empty
- [ ] Clear browser cache
- [ ] Logout và login lại
- [ ] Test UI "Phân quyền chi tiết"
- [ ] Test UI "Quyền cá nhân"

---

**Nếu vẫn lỗi sau khi làm theo tất cả bước trên, paste kết quả của 3 Debug commands cho tôi xem!** 🔍
