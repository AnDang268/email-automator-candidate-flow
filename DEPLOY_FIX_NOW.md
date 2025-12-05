# 🚨 FIX PERMISSIONS ISSUES - DEPLOY NOW

## 📋 Tóm tắt vấn đề

Từ screenshot của bạn, có 3 vấn đề:

1. ❌ **vote_show chưa thấy** trong danh sách basic permissions
2. ❌ **Granular permissions** vẫn hiển thị "Đang tải cấu trúc phân quyền..."
3. ❌ **Worker tab không thấy** trong Email Config

## 🔍 Nguyên nhân

### Issue 1: vote_show chưa thấy
**Nguyên nhân**: Frontend chưa được rebuild với code mới (đã add vote_show vào BASIC_MODULES)
**Fix**: Rebuild frontend

### Issue 2: Granular permissions loading forever
**Nguyên nhân**: RPC `get_permission_structure()` trả về `{}` (empty object)
**Fix**: Tạm thời dùng basic permissions cho vote_show, fix RPC sau

### Issue 3: Worker tab không thấy
**Nguyên nhân**: UI check permission `email_automation.worker.view` nhưng chưa được grant
**Fix**: Chạy SQL script để grant permission

---

## ✅ GIẢI PHÁP - 3 BƯỚC

### Bước 1: Chạy Database Script (2 phút)

**QUAN TRỌNG**: Dùng file **`FIX_ALL_PERMISSIONS_SUPABASE.sql`** (tương thích với Supabase)

**Nếu dùng Supabase** (KHUYẾN NGHỊ):
1. Vào Supabase Dashboard → SQL Editor
2. Copy nội dung từ file **`FIX_ALL_PERMISSIONS_SUPABASE.sql`**
3. Paste và click **Run**

**Nếu dùng psql command line**:
```bash
psql -U your_user -d your_database -f FIX_ALL_PERMISSIONS_SUPABASE.sql
```

**Kết quả mong đợi**:
```
✅ Found super_admin role
✅ Granted vote_show module permission
✅ Granted vote_show.dashboard.view
✅ Granted vote_show.dashboard.edit
✅ Granted vote_show.results.view
✅ Granted vote_show.results.export
✅ Granted email_automation.worker.view
✅ Granted email_automation.worker.edit
```

---

### Bước 2: Rebuild Frontend (2-3 phút)

Trên production server:

```bash
# Pull latest code
git pull origin claude/fix-permission-display-01MrVybnSawd64DUeVy8Uunm

# Install dependencies (if needed)
npm install

# Build
npm run build

# Restart server (chọn 1 cách phù hợp)
pm2 restart email-automator
# hoặc
sudo systemctl restart email-automator
# hoặc
pkill -f "npm run" && npm run start
```

**⚡ Quick command** (chạy tất cả cùng lúc):
```bash
git pull origin claude/fix-permission-display-01MrVybnSawd64DUeVy8Uunm && npm install && npm run build && pm2 restart email-automator
```

---

### Bước 3: Clear Browser Cache (30 giây)

1. **Clear cache**: `Ctrl + Shift + Delete` → Clear all
2. **Hard refresh**: `Ctrl + F5`
3. **Logout** và **Login** lại để reload permissions
4. Vào **Quản lý phân quyền** → Edit **super_admin** → Tab **"Chi tiết"**

---

## 🎯 Kết quả sau khi deploy

### ✅ Vote_show hiển thị
Trong **Phân quyền cơ bản**, bạn sẽ thấy:

```
Chức năng        Xem  Thêm  Sửa  Xóa  Tất cả
...
Vote Show        [ ]  [ ]  [ ]  [ ]  [Chọn hết] [Bỏ hết]
...
```

### ✅ Worker Settings hiển thị
Trong **Cấu hình hệ thống** (System Admin) → Tab **Email**, bạn sẽ thấy:
- Email Configuration list
- Email Config Form
- **Scheduled Email Worker Settings** ← Section mới (ở dưới cùng)

### ✅ Granular permissions table hiển thị
Section **"Phân quyền chi tiết theo Pages & Tabs"** sẽ không còn loading mãi.
Nhưng có thể vẫn trống vì RPC chưa fix.

---

## 🔍 Troubleshooting

### ❌ Vẫn không thấy vote_show sau khi rebuild
**Giải pháp**:
```bash
# Verify code có vote_show chưa
grep -n "vote_show" src/components/EnhancedPermissionManagement.tsx

# Phải thấy dòng này:
# 272:    'vote_show'  // TEMPORARY: Show in basic until granular permissions work
```

Nếu không thấy:
```bash
# Force pull
git fetch origin
git reset --hard origin/claude/fix-permission-display-01MrVybnSawd64DUeVy8Uunm
npm run build
pm2 restart email-automator
```

### ❌ Worker tab vẫn không thấy
**Giải pháp**:
```sql
-- Verify permissions đã grant chưa
SELECT
    p.code,
    p.name
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code IN ('email_automation_worker_view', 'email_automation_worker_edit');
```

Phải thấy 2 rows:
- `email_automation_worker_view`
- `email_automation_worker_edit`

Nếu không thấy, chạy lại migration:
```bash
psql -U your_user -d your_database -f supabase/migrations/20251204000000_add_granular_permission_actions.sql
```

### ❌ Granular permissions vẫn loading
**Đây là expected behavior!** RPC `get_permission_structure()` vẫn broken.
Tạm thời dùng basic permissions cho vote_show.
Fix RPC sẽ là task riêng.

---

## 📊 Verification Checklist

- [ ] Database script chạy thành công (thấy ✅ messages)
- [ ] Frontend rebuild xong (không có errors)
- [ ] Server restart xong
- [ ] Browser cache cleared
- [ ] Logout/login lại
- [ ] vote_show hiển thị trong basic permissions
- [ ] Worker Settings hiển thị trong Cấu hình hệ thống > Email tab
- [ ] Có thể check/uncheck vote_show permissions
- [ ] Có thể vào Worker Settings tab

---

## 🎉 Summary

**Files đã tạo**:
- ✅ `FIX_ALL_PERMISSIONS_ISSUES.sql` - Script grant permissions
- ✅ `DEPLOY_FIX_NOW.md` - Hướng dẫn này

**Commits**:
- `c5c2f77` - fix: Add comprehensive script to grant vote_show and worker permissions
- `87ded25` - docs: Add complete PR description for manual PR creation
- `233053d` - docs: Add production deployment guide and script
- `c517424` - temp: Add vote_show back to basic permissions until RPC is fixed

**Time estimate**: 5-10 phút total

---

## 📞 Nếu vẫn gặp vấn đề

Chạy diagnostic query này và gửi kết quả:

```sql
-- 1. Check vote_show permissions exist
SELECT code, name, level, path, is_active
FROM permissions
WHERE module = 'vote_show'
ORDER BY level;

-- 2. Check worker permissions exist
SELECT code, name, path, is_active
FROM permissions
WHERE path LIKE '%worker%';

-- 3. Check super_admin grants
SELECT COUNT(*) as total_permissions
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin';

-- 4. Check current user's role
SELECT r.code, r.name
FROM users u
JOIN roles r ON r.id = u.role_id
WHERE u.email = 'your_email@example.com';  -- Replace with your email
```

---

**Ready to deploy!** 🚀

Bắt đầu từ **Bước 1** và theo dõi kỹ output của mỗi command.
