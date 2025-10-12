# 🚨 HƯỚNG DẪN FIX LỖI 406 - app_config Table

## ❌ Vấn đề
- System-admin page hiển thị lỗi **406 (Not Acceptable)**
- Console cho thấy 4 lỗi từ Supabase API: `/rest/v1/app_config`
- Nguyên nhân: **RLS policies đang block authenticated users**

## ✅ Giải pháp: Chạy SQL Script để fix RLS

### Bước 1: Mở Supabase SQL Editor

1. Truy cập: https://supabase.com/dashboard
2. Chọn project: **email-automator-candidate-flow**
3. Click menu bên trái: **SQL Editor**
4. Click nút **+ New query**

### Bước 2: Copy & Paste SQL Script

Mở file: `FIX_APP_CONFIG_RLS_406.sql`

Hoặc copy toàn bộ nội dung sau:

```sql
BEGIN;

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can view public app config" ON app_config;
DROP POLICY IF EXISTS "Authenticated users can manage app config" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_read" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_write" ON app_config;
DROP POLICY IF EXISTS "app_config_all_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_authenticated_all" ON app_config;
DROP POLICY IF EXISTS "app_config_public_read" ON app_config;

-- Create new permissive policies
CREATE POLICY "app_config_authenticated_all"
  ON app_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "app_config_public_read"
  ON app_config
  FOR SELECT
  TO anon
  USING (is_public = true);

-- Ensure RLS is enabled
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

COMMIT;
```

### Bước 3: Chạy Script

1. Paste SQL vào SQL Editor
2. Click nút **Run** (hoặc Ctrl+Enter)
3. Đợi ~2 giây để SQL chạy xong
4. Kiểm tra kết quả ở phần **Results**

### Bước 4: Verify (Kiểm tra)

Chạy query này để verify policies đã được tạo:

```sql
SELECT
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'app_config'
ORDER BY policyname;
```

**Kết quả mong đợi:**

| policyname | permissive | roles | cmd |
|------------|------------|-------|-----|
| app_config_authenticated_all | PERMISSIVE | {authenticated} | ALL |
| app_config_public_read | PERMISSIVE | {anon} | SELECT |

### Bước 5: Test Lại System-Admin Page

1. Quay lại trang: https://hrflow.kienthanhtin.com/system-admin
2. **Hard refresh**: Ctrl+Shift+R (Windows) hoặc Cmd+Shift+R (Mac)
3. Mở Console (F12)
4. Kiểm tra:
   - ✅ Console hiển thị: **"No Issues"**
   - ✅ Không còn lỗi 406
   - ✅ Page load thành công với status cards

---

## 📋 Technical Details

### Vấn đề RLS
- RLS (Row Level Security) đang enable trên table `app_config`
- Nhưng **không có policy nào cho phép authenticated users đọc data**
- PostgREST API trả về **406 Not Acceptable** thay vì 403/401

### Giải pháp RLS
- **Policy mới**: `app_config_authenticated_all`
  - Cho phép **ALL operations** (SELECT, INSERT, UPDATE, DELETE)
  - Áp dụng cho: **authenticated users**
  - USING: `true` (không có điều kiện lọc)
  - WITH CHECK: `true` (cho phép tất cả inserts/updates)

- **Policy cho anon**: `app_config_public_read`
  - Chỉ cho phép **SELECT**
  - Áp dụng cho: **anonymous users**
  - USING: `is_public = true` (chỉ configs công khai)

---

## 🔍 Troubleshooting

### Nếu vẫn còn lỗi 406:
1. **Clear browser cache**:
   - DevTools (F12) → Network tab → Right-click → Clear browser cache

2. **Check authentication**:
   ```sql
   SELECT auth.uid();  -- Should return your user UUID
   SELECT auth.role(); -- Should return 'authenticated'
   ```

3. **Check RLS is enabled**:
   ```sql
   SELECT tablename, rowsecurity
   FROM pg_tables
   WHERE tablename = 'app_config';
   -- rowsecurity should be TRUE
   ```

4. **Verify có data**:
   ```sql
   SELECT COUNT(*) FROM app_config;
   -- Should return number > 0
   ```

### Nếu SQL script fail:
- Chạy từng section riêng lẻ (không dùng BEGIN/COMMIT)
- Check error message trong Results panel
- Liên hệ với dev team để support

---

## 📞 Support

Nếu vẫn gặp lỗi, gửi screenshot của:
1. Console errors (F12 → Console tab)
2. Network errors (F12 → Network tab, filter: "app_config")
3. SQL Editor results sau khi chạy script

---

**Created**: 2025-10-12
**Author**: Claude Code
**Project**: KTT HR Automation
