# Permission Issues Checklist - Toàn bộ trang

## 🐛 Issues Found in Permission Management UI

### Issue #1: Chỉ hiển thị 2 modules (Master Data, Talent Pool)
**Vị trí:** Quản lý phân quyền → Edit Role → Tab "Chi tiết"

**Hiện trạng:**
- Chỉ hiển thị 2 modules: Master Data và Talent Pool
- Thiếu 15 modules khác: users, candidates, applications, email_templates, v.v.

**Nguyên nhân:**
- Database thiếu module permissions (level 0)
- RPC function `get_permission_structure()` chỉ trả về 2 modules
- Code: `src/components/EnhancedPermissionManagement.tsx:224`

**Fix:**
```bash
bash run-permissions-migration.sh
```

Migration sẽ tạo 17 modules:
- users, email_logs, email_automation, reports, talent_pool, system
- migrations, system_debug
- candidates, applications, email_templates
- assets, contracts, analytics, calendar, network
- user_resources, evaluation, routing_templates, master_data

---

### Issue #2: Personal Permissions Dialog không load
**Vị trí:** User Management → Click user icon → Tab "Thêm quyền mới"

**Hiện trạng:**
- Dropdown permissions trống, không load gì cả
- Không thể grant/revoke permissions cho user

**Nguyên nhân:**
- Thiếu RPC function `get_all_permissions_list()`
- Code: `src/components/UserPermissionOverrideDialog.tsx:122`

**Fix:**
- Migration: `20251125000001_fix_get_all_permissions_list.sql`
- Included in `run-permissions-migration.sh`

---

### Issue #3: Tab "Email đã đặt lịch" không hiển thị
**Vị trí:** Dashboard → Tabs (phải có 3 tabs)

**Hiện trạng:**
- Chỉ có 2 tabs: Ứng viên, Talent Pool
- Thiếu tab: Email đã đặt lịch

**Nguyên nhân:**
- Permission `email_automation.scheduled.view` chưa được grant
- Code: `src/pages/Dashboard.tsx:619-621`
- Permission check: `can.viewEmailAutomation()`

**Fix:**
- Migration: `20251126000000_ensure_email_automation_permissions.sql`
- Included in `run-permissions-migration.sh`

---

### Issue #4: Checkbox "Bật module" không hoạt động đúng
**Vị trí:** Edit Role → Tab "Chi tiết" → Checkbox "Bật module (chọn tất cả)"

**Hiện trạng:**
- Checkbox có thể bị disabled hoặc không sync với permissions thực tế
- Khi tick checkbox, có thể không tick tất cả sub-permissions bên trong

**Nguyên nhân potent:**
- Logic `hasAnyPermission` (dòng 1695) chỉ check nếu module key tồn tại
- Nếu module chưa có permission nào → checkbox off → nội dung bên trong không hiển thị (dòng 1718)
- Có thể gây confuse cho user

**Cách kiểm tra:**
- Sau khi chạy migration, mở edit role
- Click checkbox "Bật module" cho một module
- Verify tất cả permissions bên trong đã được tick

---

### Issue #5: Module không có pages/tabs vẫn xuất hiện
**Vị trí:** Edit Role → Tab "Chi tiết" → Granular permissions section

**Hiện trạng (có thể xảy ra):**
- Modules không có granular structure vẫn xuất hiện trong "Chi tiết"
- Nhưng không có nội dung bên trong (pages/tabs)

**Code:** Dòng 1689-1692
```typescript
.filter(([moduleKey, moduleConfig]: [string, any]) => {
  // Only show modules that have actual pages with content
  return moduleConfig.pages && Object.keys(moduleConfig.pages).length > 0;
})
```

**Trạng thái:** ✅ Đã có filter, không phải bug

---

### Issue #6: Basic permissions table có thể thiếu modules
**Vị trí:** Edit Role → Tab "Cơ bản" → Permissions table

**Hiện trạng:**
- Table chỉ hiển thị modules trong `BASIC_MODULES` constant
- Nếu có module mới, cần update hardcoded list

**Code:** Dòng 251
```typescript
const BASIC_MODULES = ['users', 'email_logs', 'email_automation', 'reports', 'talent_pool', 'system', 'migrations', 'system_debug'];
```

**Tiềm năng bug:**
- Nếu thêm basic module mới (không có granular structure)
- Phải nhớ update `BASIC_MODULES` array
- Ngược lại, module sẽ không hiển thị ở cả 2 tab (Cơ bản và Chi tiết)

**Suggestion:**
- Auto-detect basic modules = modules không có pages trong `granularPermissionStructure`
- Không hardcode list

---

### Issue #7: Permission labels thiếu translations
**Vị trí:** Dropdown permissions, module names

**Hiện trạng:**
- Một số labels dùng tiếng Anh: "Email Templates", "Email Logs"
- Không nhất quán với UI tiếng Việt

**Code:** Dòng 155-177
```typescript
const categoryLabels: Record<string, string> = {
  email_templates: 'Email Templates',  // Should be "Mẫu email"
  email_logs: 'Email Logs',           // Should be "Nhật ký email"
  // ...
}
```

**Fix suggestion:**
```typescript
email_templates: 'Mẫu email',
email_logs: 'Nhật ký email',
email_automation: 'Tự động hóa email',
```

---

## 🔍 Cách Kiểm Tra (Diagnostic)

### 1. Chạy script kiểm tra:
```bash
export DATABASE_URL='your_database_url'
bash check-permissions-status.sh
```

Script này sẽ báo cáo:
- ✅ Số lượng modules (level 0)
- ✅ Số lượng permissions tổng cộng
- ✅ Modules nào thiếu
- ✅ RPC functions có tồn tại không
- ✅ Super admin có đủ permissions không
- ✅ Email automation permissions

### 2. Kiểm tra browser console:
```javascript
// Trong Permission Management page
console.log("Permission structure:", granularPermissionStructure);
console.log("Permission categories:", permissionCategories);
console.log("Basic categories:", basicCategories);
console.log("Granular categories:", granularCategories);
```

### 3. Kiểm tra database trực tiếp:
```sql
-- Modules
SELECT COUNT(*) FROM permissions WHERE level = 0 AND is_active = true;
-- Expected: 17+

-- All permissions
SELECT COUNT(*) FROM get_all_permissions_list();
-- Expected: 100+

-- Email automation
SELECT COUNT(*) FROM permissions WHERE code LIKE 'email_automation%';
-- Expected: 7+

-- Permission structure
SELECT jsonb_object_keys(get_permission_structure());
-- Expected: All module names
```

---

## 🛠️ Cách Sửa (Fix All Issues)

### Bước 1: Chạy migrations
```bash
export DATABASE_URL='your_database_url'
bash run-permissions-migration.sh
```

### Bước 2: Verify migrations thành công
```bash
bash check-permissions-status.sh
```

### Bước 3: Clear browser cache
- Ctrl + Shift + Delete
- Select "Cached images and files"
- Clear data

### Bước 4: Hard refresh
- Ctrl + F5 (hoặc Cmd + Shift + R trên Mac)

### Bước 5: Log out và log in lại
- Để refresh permissions trong session

### Bước 6: Kiểm tra từng feature
1. ✅ Permission Management → Edit role → Tab "Chi tiết" → Thấy 17 modules
2. ✅ User Management → User icon → Tab "Thêm quyền mới" → Dropdown có permissions
3. ✅ Dashboard → Thấy tab "Email đã đặt lịch"
4. ✅ Checkboxes hoạt động đúng, sync permissions

---

## 📊 Expected Results

### Permission Management UI (Tab "Chi tiết"):
```
Master Data                      ☑ Bật module (chọn tất cả)
  └─ [Table with pages/tabs]

Talent Pool                      ☑ Bật module (chọn tất cả)
  └─ [Table with pages/tabs]

Candidates                       ☐ Bật module (chọn tất cả)
  └─ [Hidden until checked]

Applications                     ☐ Bật module (chọn tất cả)
  └─ [Hidden until checked]

Email Templates                  ☐ Bật module (chọn tất cả)
  └─ [Hidden until checked]

... (và 12 modules khác)
```

### Permission Management UI (Tab "Cơ bản"):
```
Module              Xem  Thêm  Sửa  Xóa
Users               ☑    ☑     ☑    ☑
Email Logs          ☑    ☐     ☐    ☐
Email Automation    ☑    ☑     ☑    ☑
Reports             ☑    ☐     ☑    ☐
Talent Pool         ☑    ☑     ☑    ☑
System              ☑    ☑     ☑    ☑
... (8 modules total)
```

### Dashboard:
```
[Ứng viên] [Talent Pool] [Email đã đặt lịch]
     ↑           ↑              ↑
  Tab 1       Tab 2         Tab 3 (NEW!)
```

---

## 🚨 Common Errors & Solutions

### Error: "function get_permission_structure() does not exist"
**Solution:** Run migrations
```bash
bash run-permissions-migration.sh
```

### Error: UI still shows only 2 modules after migration
**Solution:**
1. Check migration success: `bash check-permissions-status.sh`
2. Clear browser cache
3. Hard refresh (Ctrl + F5)
4. Check console for errors

### Error: Permissions not saving
**Solution:**
- Check RLS policies on `role_permissions` table
- Verify user has permission to update roles
- Check browser console for API errors

---

## 📝 Files Modified

- ✅ `run-permissions-migration.sh` - Chạy 3 migrations
- ✅ `check-permissions-status.sh` - Diagnostic script
- ✅ `FIXES_SUMMARY.md` - Chi tiết fixes
- ✅ `PERMISSION_ISSUES_CHECKLIST.md` - Checklist này

---

## 🎯 Summary

**3 Critical Issues:**
1. ❌ Missing modules (chỉ có 2/17)
2. ❌ Personal permissions dialog không load
3. ❌ Email tab không hiển thị

**4 Minor Issues:**
4. ⚠️ Checkbox logic có thể confuse
5. ⚠️ Module filtering đã OK
6. ⚠️ Hardcoded BASIC_MODULES list
7. ⚠️ Thiếu Vietnamese translations

**Fix:**
```bash
export DATABASE_URL='your_url'
bash run-permissions-migration.sh
```

**Then:**
- Ctrl + F5 (hard refresh)
- Log out/in
- Verify với `check-permissions-status.sh`

---

**Last Updated:** 2025-11-26
**Author:** Claude (AI Assistant)
