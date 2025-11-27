# 🚨 HƯỚNG DẪN FIX SIDEBAR THIẾU MENU

## ❌ Vấn đề hiện tại
Super Admin sidebar chỉ hiển thị 4 menu items:
- Danh sách
- Thêm mới
- Import CV
- Phỏng vấn của tôi

**Thiếu:**
- Analytics Dashboard
- Routing Templates
- Quản lý Lịch
- Toàn bộ nhóm Voting (4 items)
- Toàn bộ nhóm Tài sản (4 items)
- Danh mục trong Quản trị

---

## 🔥 Root Cause
RPC function `get_user_permissions_relational()` trả về **FLAT structure**:
```json
{"analytics_view": true, "candidates_view": true}
```

Frontend cần **NESTED structure**:
```json
{"analytics": {"view": true}, "candidates": {"view": true}}
```

Kết quả: `permissions?.analytics?.view` = `undefined` → Menu bị **ẨN**!

---

## ✅ Giải pháp

### Bước 1: Lấy DATABASE_URL
```bash
# Từ .env file
cat .env | grep DATABASE_URL

# Hoặc từ Supabase dashboard
# Project Settings → Database → Connection string
```

### Bước 2: Chạy migrations

**Option A: Chạy TẤT CẢ migrations (nếu chưa chạy bao giờ)**
```bash
export DATABASE_URL='postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres'
bash run-permissions-migration.sh
```

**Option B: Chỉ chạy Migration 4 (nếu đã chạy migrations 1-3)**
```bash
export DATABASE_URL='postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres'
bash run-migration-4-only.sh
```

**Option C: Dùng Supabase CLI**
```bash
npx supabase db push
```

### Bước 3: Test RPC function
```bash
psql "$DATABASE_URL" -f test-rpc-transform.sql
```

**Expected output:**
```
TEST 3: All modules should show ✅ has_view
  analytics       | {"view": true, "add": true, ...}  | ✅
  candidates      | {"view": true, "add": true, ...}  | ✅
  calendar        | {"view": true, "add": true, ...}  | ✅

TEST 4: ✅ PASS - 20+ modules found
```

### Bước 4: Clear browser cache & refresh UI
1. **Clear cache:** Ctrl + Shift + Delete (chọn "Cached images and files")
2. **Hard refresh:** Ctrl + F5
3. **Logout** và **Login lại** với tài khoản Super Admin

### Bước 5: Verify sidebar
Sau khi login, sidebar phải hiển thị:

**✅ Ứng viên (8 items):**
- Danh sách ✅
- Thêm mới ✅
- Import CV ✅
- Báo cáo đánh giá ✅ (NEW)
- Analytics Dashboard ✅ (NEW)
- Routing Templates ✅ (NEW)
- Quản lý Lịch ✅ (NEW)
- Phỏng vấn của tôi ✅

**✅ Voting (4 items):** (NEW GROUP)
- Dashboard
- Kết quả
- Quản lý hệ thống
- Thống kê

**✅ Tài sản (4 items):** (NEW GROUP)
- Hạ tầng Mạng
- Tài sản & Thiết bị
- Hợp đồng & Dịch vụ
- Tài nguyên Người dùng

**✅ Quản trị (3 items):**
- Cấu hình hệ thống ✅
- Người dùng ✅
- Danh mục ✅ (NEW)

---

## 🐛 Troubleshooting

### Lỗi: "DATABASE_URL not set"
```bash
# Check if variable is set
echo $DATABASE_URL

# Set it
export DATABASE_URL='postgresql://...'
```

### Lỗi: "function already exists"
**This is NORMAL!** Migration sẽ DROP và CREATE lại function. Bỏ qua lỗi này.

### Lỗi: "No super_admin user found"
```sql
-- Tạo hoặc update user thành super_admin
UPDATE profiles
SET role_code = 'super_admin'
WHERE email = 'your-email@example.com';
```

### Sidebar vẫn thiếu menu sau khi refresh
1. Check xem migration chạy thành công chưa:
```bash
psql "$DATABASE_URL" -f verify-current-state.sql
```

2. Check console browser (F12) xem có lỗi không

3. Test RPC function:
```bash
psql "$DATABASE_URL" -f test-rpc-transform.sql
```

4. **Logout hoàn toàn** (đừng chỉ refresh):
   - Click "Đăng xuất"
   - Đóng browser
   - Mở browser mới
   - Login lại

### Permission Management vẫn chỉ hiển thị 2 modules
Chạy lại **TẤT CẢ** migrations:
```bash
bash run-permissions-migration.sh
```

---

## 📝 Chi tiết kỹ thuật

### Migrations đã tạo:
1. `20251125000006_fix_all_module_permissions.sql` - Tạo 20 modules
2. `20251125000001_fix_get_all_permissions_list.sql` - RPC cho personal permissions
3. `20251126000000_ensure_email_automation_permissions.sql` - Email automation module
4. `20251127000000_fix_get_user_permissions_transform.sql` - **Fix RPC transformation** (CRITICAL!)

### RPC Function mới:
```sql
CREATE OR REPLACE FUNCTION get_user_permissions_relational(p_user_id uuid)
RETURNS jsonb
```

**Input:** User ID
**Output:** NESTED permissions object

**Transform logic:**
- `analytics.view` → `{analytics: {view: true}}`
- `email_automation.scheduled.view` → `{email_automation: {scheduled: {view: true}}}`
- Handles level 0-4+ nesting

### Files để debug:
- `verify-current-state.sql` - Check database state
- `test-rpc-transform.sql` - Test RPC function
- `check-permissions-status.sh` - Overall status check

---

## 💡 Quick Fix Commands

```bash
# 1. Set database URL
export DATABASE_URL='postgresql://postgres:YOUR_PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres'

# 2. Run migration 4 only
bash run-migration-4-only.sh

# 3. Clear browser, logout, login

# Done! ✅
```

---

**Last Updated:** 2025-11-27
**Status:** ✅ Migration ready
**Priority:** 🔥 CRITICAL
