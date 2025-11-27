# Bug Fixes Summary

## Issues Fixed

### 1. **Personal Permissions Dialog Not Loading** (Quyền cá nhân)
**Problem:** Permission dropdown doesn't load when editing user permissions.

**Root Cause:** Missing `get_all_permissions_list()` RPC function in database.

**Solution:**
- Migration: `20251125000001_fix_get_all_permissions_list.sql`
- Creates RPC function that returns all active permissions

---

### 2. **"Email đã đặt lịch" Tab Not Visible** (Tab không hiển thị)
**Problem:** The "Email đã đặt lịch" tab doesn't appear in Dashboard.

**Root Cause:** `email_automation.scheduled.view` permission not granted to admin roles.

**Solution:**
- Migration: `20251126000000_ensure_email_automation_permissions.sql`
- Creates email_automation module + 6 sub-permissions
- Grants all to super_admin, hr_admin, admin roles

**Tab Location:** Dashboard → Tabs (next to "Talent Pool")

---

### 3. **Permission Management UI Shows Only 2 Modules** (Thiếu modules)
**Problem:** Permission management page only shows 2 modules (Master Data, Talent Pool) instead of all 20 modules.

**Root Cause:** Database missing module-level permissions (level 0). The `get_permission_structure()` RPC function queries `permissions` table for `level = 0` modules, but only 2 exist.

**Solution:**
- Migration: `20251125000006_fix_all_module_permissions.sql`
- Creates ALL 20 modules + their basic permissions:
  - users, candidates, applications, email_templates, email_logs, email_automation
  - reports, talent_pool, system, migrations, system_debug
  - network, contracts, assets, analytics, calendar
  - user_resources, evaluation, routing_templates, master_data
- Grants all module-level permissions to super_admin

**Expected Result:** Permission management page should display all 20 modules with their respective actions (Xem, Thêm, Sửa, Xóa).

---

### 4. 🔥 **Super Admin Sidebar Missing Menu Items** (CRITICAL - Sidebar thiếu menu)
**Problem:** Super Admin user cannot see menu items in sidebar:
- ❌ "Danh sách" (Candidate list)
- ❌ "Analytics Dashboard"
- ❌ "Routing Templates"
- ❌ "Quản lý Lịch" (Calendar)
- ❌ Entire "Voting" group (Dashboard, Kết quả, Quản lý hệ thống, Thống kê)
- ❌ Entire "Tài sản" group (Hạ tầng Mạng, Tài sản & Thiết bị, Hợp đồng, Tài nguyên Người dùng)
- ❌ "Danh mục" in Quản trị group

**Root Cause:** RPC function `get_user_permissions_relational` returns **FLAT structure** but frontend needs **NESTED structure**:
- **RPC returns:** `{"analytics_view": true, "candidates_view": true}`
- **Frontend needs:** `{"analytics": {"view": true}, "candidates": {"view": true}}`
- Sidebar checks: `permissions?.analytics?.view` → `undefined` → menu **HIDDEN**!

**Code References:**
- `src/components/OperaStyleSidebar.tsx:342-356` - Menu visibility logic
- `src/components/OperaStyleSidebar.tsx:65` - Requires 'candidates' permission
- `src/hooks/usePermissions.tsx:266-335` - Default permissions (all new modules = `view: false`)
- `src/hooks/usePermissions.tsx:346` - Calls RPC expecting nested structure

**Solution:**
- Migration: `20251127000000_fix_get_user_permissions_transform.sql`
- Rewrites `get_user_permissions_relational()` RPC function
- Transforms flat DB structure to nested frontend structure
- Handles multi-level nesting (e.g., `email_automation.scheduled.view`)

**Expected Result:**
- All sidebar menu items visible to Super Admin
- "Ứng viên" group: 8 items
- "Voting" group: 4 items
- "Tài sản" group: 4 items
- "Quản trị" group: 3 items

---

## How to Apply Fixes

### Option 1: Using provided script (Recommended)
```bash
export DATABASE_URL='your_database_url_here'
bash run-permissions-migration.sh
```

This script runs 4 migrations in order:
1. Creates all 20 modules (CRITICAL - must run first!)
2. Creates get_all_permissions_list() function
3. Creates and grants email_automation permissions
4. Fixes RPC function to transform FLAT→NESTED structure (CRITICAL for sidebar!)

### Option 2: Using npx supabase
```bash
npx supabase db push
```

### Option 3: Run migrations manually
```bash
# Fix 1: Create all modules
psql "$DATABASE_URL" -f supabase/migrations/20251125000006_fix_all_module_permissions.sql

# Fix 2: Personal permissions
psql "$DATABASE_URL" -f supabase/migrations/20251125000001_fix_get_all_permissions_list.sql

# Fix 3: Email automation tab
psql "$DATABASE_URL" -f supabase/migrations/20251126000000_ensure_email_automation_permissions.sql
```

---

## Verification Steps

### 1. Personal Permissions Dialog
- [ ] Go to User Management (Quản lý người dùng)
- [ ] Click user's permission icon (UserCog)
- [ ] Tab "Thêm quyền mới" → Dropdown should load with all permissions
- [ ] Grant/revoke permissions and verify they persist

### 2. Email đã đặt lịch Tab
- [ ] Refresh browser (Ctrl + F5)
- [ ] Log out and log back in
- [ ] Go to Dashboard
- [ ] Verify 3 tabs: Ứng viên, Talent Pool, **Email đã đặt lịch** ✅
- [ ] Click "Email đã đặt lịch" tab → Component loads

### 3. Permission Management UI
- [ ] Go to Permission Management (Quản lý phân quyền)
- [ ] Edit any role (e.g., super_admin)
- [ ] Tab "Chi tiết" (Detailed permissions)
- [ ] Should see **ALL 20 modules**, NOT just 2!
- [ ] Each module should have: Xem, Thêm, Sửa, Xóa checkboxes

### 4. Database Verification
```sql
-- Should return 20+ modules
SELECT COUNT(*) as module_count
FROM permissions
WHERE level = 0 AND is_active = true;

-- Should list all modules
SELECT code FROM permissions
WHERE level = 0 AND is_active = true
ORDER BY code;

-- Should return 100+ permissions
SELECT COUNT(*) FROM get_all_permissions_list();

-- Should return 7 for super_admin
SELECT COUNT(*) FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code LIKE 'email_automation%'
AND rp.granted = true;

-- Should return all module names
SELECT jsonb_object_keys(get_permission_structure()) as module
ORDER BY 1;
```

---

## Files Modified/Created

### New Migrations:
- ✅ `supabase/migrations/20251125000006_fix_all_module_permissions.sql` (CRITICAL!)
- ✅ `supabase/migrations/20251126000000_ensure_email_automation_permissions.sql`

### Existing Migration (already existed):
- ✅ `supabase/migrations/20251125000001_fix_get_all_permissions_list.sql`

### Helper Files:
- ✅ `run-permissions-migration.sh` (updated to run all 3 migrations)
- ✅ `FIXES_SUMMARY.md` (this file)

---

## Technical Details

### Code Locations

**Permission Management UI:**
- `src/components/EnhancedPermissionManagement.tsx:224` - Calls `get_permission_structure()`
- `src/components/EnhancedPermissionManagement.tsx:258` - Filters granular categories
- Only displays modules returned by `get_permission_structure()`

**Personal Permissions Dialog:**
- `src/components/UserPermissionOverrideDialog.tsx:122` - Calls `get_all_permissions_list()`

**Email Tab:**
- `src/pages/Dashboard.tsx:619-621` - Conditional rendering
- `src/hooks/usePermissions.tsx:642` - `viewEmailAutomation()` check

### Database Structure
```
permissions table:
- level 0: Modules (17 modules)
- level 1: Module-level actions (module.view, module.add, etc.)
- level 2+: Page/tab-level permissions (module.page.action)

RPC functions:
- get_permission_structure(): Returns nested JSONB structure for UI
- get_all_permissions_list(): Returns flat list of all permissions
```

---

## Common Issues

### Issue: Still only seeing 2 modules after migration
**Solution:** 
1. Verify migration ran successfully: Check database using verification queries above
2. Clear browser cache: Ctrl + Shift + Delete
3. Hard refresh: Ctrl + F5
4. Check browser console for errors

### Issue: Migration fails with "permission already exists"
**Solution:** 
- Migration uses `ON CONFLICT DO UPDATE`, should handle duplicates
- If still fails, check error message for specific conflict

### Issue: UI shows modules but no checkboxes
**Solution:**
- Check `get_permission_structure()` returns correct format
- Verify level 1 permissions exist for each module

---

**Last Updated:** 2025-11-26
**Author:** Claude (AI Assistant)

**Summary:**
- ✅ Fixed personal permissions dialog
- ✅ Fixed "Email đã đặt lịch" tab visibility
- ✅ Fixed permission management UI to show all 17 modules
