# FIX SUPER ADMIN MISSING UI - EXECUTION GUIDE

## 🚨 CRITICAL ISSUE
Super admin chỉ thấy 6/25+ menu items (2 sections thay vì 7 sections)

## ✅ SOLUTION READY
Migration file đã sẵn sàng để chạy: `supabase/migrations/20251124120000_grant_all_permissions_to_super_admin.sql`

---

## 📝 BƯỚC 1: CHẠY MIGRATION

### Option A: Qua Supabase Dashboard (RECOMMENDED)
1. Mở Supabase Dashboard
2. Vào **SQL Editor**
3. Copy toàn bộ nội dung file: `supabase/migrations/20251124120000_grant_all_permissions_to_super_admin.sql`
4. Paste vào SQL Editor
5. Click **Run**

### Option B: Qua Supabase CLI
```bash
npx supabase db push
```

---

## 📊 BƯỚC 2: VERIFY PERMISSIONS

Sau khi chạy migration, verify kết quả bằng query sau:

```sql
-- Check total permissions granted to super_admin
SELECT
    r.code as role,
    COUNT(*) as total_permissions,
    COUNT(*) FILTER (WHERE p.path LIKE 'email_automation%') as email_perms,
    COUNT(*) FILTER (WHERE p.path LIKE 'candidates%') as candidate_perms,
    COUNT(*) FILTER (WHERE p.code LIKE '%view%') as view_perms,
    COUNT(*) FILTER (WHERE p.code = 'access_admin_features') as admin_access
FROM roles r
LEFT JOIN role_permissions rp ON rp.role_id = r.id
LEFT JOIN permissions p ON p.id = rp.permission_id
WHERE r.code = 'super_admin'
GROUP BY r.code;
```

### Expected Result:
```
role         | total_permissions | email_perms | candidate_perms | view_perms | admin_access
-------------|-------------------|-------------|-----------------|------------|-------------
super_admin  | 50-60+           | 7+          | 6+              | 20+        | 1
```

---

## 🔍 BƯỚC 3: VERIFY SPECIFIC CRITICAL PERMISSIONS

```sql
-- Check critical permissions for UI visibility
SELECT
    p.code,
    p.name,
    p.path,
    CASE
        WHEN rp.id IS NOT NULL THEN '✅ GRANTED'
        ELSE '❌ MISSING'
    END as status
FROM permissions p
LEFT JOIN role_permissions rp ON rp.permission_id = p.id
LEFT JOIN roles r ON r.id = rp.role_id AND r.code = 'super_admin'
WHERE p.code IN (
    'access_admin_features',  -- Cho Email Config
    'view_master_data',       -- Cho Master Data menu
    'view_vote_show',         -- Cho Voting menu
    'view_analytics',         -- Cho Analytics menu
    'view_assets',            -- Cho Assets menu
    'view_calendar',          -- Cho Calendar menu
    'email_automation_worker_view'  -- Cho Worker Settings tab
)
ORDER BY p.code;
```

### Expected: Tất cả đều phải "✅ GRANTED"

---

## 🌐 BƯỚC 4: TEST TRÊN UI

### 4a. Hard Refresh Browser
```
Ctrl + Shift + R  (Windows/Linux)
Cmd + Shift + R   (Mac)
```

### 4b. Kiểm tra Sidebar
Sau khi refresh, sidebar phải hiển thị **7 sections**:

#### ✅ Expected Sidebar Structure:
```
📍 Trang chủ (1 item)

👥 Quản lý ứng viên (4 items)
   - Danh sách ứng viên
   - Thêm ứng viên
   - Import CV
   - Phỏng vấn của tôi

🗳️ Hệ thống Voting (4 items)  ← PHẢI HIỆN
   - Vote Show
   - Quản lý Vote Show
   - Voting Dashboard
   - Vote Results

📊 Báo cáo & Phân tích (2 items)  ← PHẢI HIỆN
   - Analytics Dashboard
   - Evaluation Reports

🏢 Quản lý tài sản & Hạ tầng (4 items)  ← PHẢI HIỆN
   - Assets
   - Contracts
   - Network
   - User Resources

📅 Lịch & Phỏng vấn (3 items)  ← PHẢI HIỆN
   - Calendar
   - Schedule Interviews
   - Interview Evaluation

⚙️ Quản trị hệ thống (7+ items)  ← MỞ RỘNG
   - Cấu hình hệ thống
   - Email Config          ← PHẢI HIỆN
   - Người dùng
   - Roles & Permissions
   - Danh mục (Master Data) ← PHẢI HIỆN
   - Nhóm quyền
   - Templates
```

### 4c. Kiểm tra Email Config
1. Click vào **Quản trị hệ thống** → **Email Config**
2. Phải thấy 3 tabs:
   - ✅ Cấu hình SMTP
   - ✅ Email đã đặt lịch
   - ✅ **Worker Settings** ← PHẢI HIỆN

### 4d. Kiểm tra Worker Settings Tab
1. Click vào tab **Worker Settings**
2. Phải thấy form cấu hình worker
3. **KHÔNG** có message "Không có quyền truy cập"

---

## ❌ TROUBLESHOOTING

### Vấn đề 1: Migration lỗi "function already exists"
**Solution:** Migration file đã có DROP statement, không sao cả. Cứ chạy tiếp.

### Vấn đề 2: UI vẫn chưa hiện đủ
**Solution:**
```sql
-- Debug: Check xem super_admin có những permission nào
SELECT p.path, p.name
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
ORDER BY p.path;
```

Nếu vẫn thiếu, chạy script debug:
```bash
# Copy và chạy trong SQL Editor
cat DEBUG_SUPER_ADMIN_PERMISSIONS.sql
```

### Vấn đề 3: Permissions có trong DB nhưng UI không hiện
**Possible causes:**
1. Cache: Hard refresh (Ctrl + Shift + R)
2. usePermissions hook không load đúng: Check console.log
3. RPC function không trả về đúng: Test bằng:
```sql
SELECT get_role_permissions_relational('super_admin');
```

---

## 📋 CHECKLIST HOÀN THÀNH

- [ ] ✅ Chạy migration 20251124120000_grant_all_permissions_to_super_admin.sql
- [ ] ✅ Verify: Query cho thấy 50-60+ permissions
- [ ] ✅ Verify: Tất cả critical permissions = GRANTED
- [ ] ✅ Hard refresh browser
- [ ] ✅ Sidebar hiện đủ 7 sections
- [ ] ✅ Email Config menu item visible
- [ ] ✅ Worker Settings tab accessible
- [ ] ✅ Không còn "Không có quyền truy cập" messages

---

## 🎯 EXPECTED RESULT

### Before (Current):
```
Sidebar: 2 sections
Items visible: 6
Missing: 19+ menu items
Email Config: ❌ Thiếu
Worker Settings: ❌ Thiếu
Master Data: ❌ Thiếu
Voting: ❌ Thiếu
Analytics: ❌ Thiếu
Assets: ❌ Thiếu
```

### After (Expected):
```
Sidebar: 7 sections ✅
Items visible: 25+ ✅
Email Config: ✅ Hiện
Worker Settings: ✅ Accessible
Master Data: ✅ Hiện
Voting: ✅ Hiện
Analytics: ✅ Hiện
Assets: ✅ Hiện
```

---

## 📞 NẾU VẪN CÓ VẤN ĐỀ

Provide the following info:
1. Screenshot of sidebar after fix
2. Result of verification query (BƯỚC 2)
3. Console.log errors (if any)
4. Browser console: localStorage.getItem('sb-auth-token')
