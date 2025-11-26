# Bug Fixes Summary

## Issues Fixed

### 1. **Personal Permissions Not Saving** (Quyền cá nhân)
**Problem:** When editing user personal permissions, checkboxes don't stay ticked after saving.

**Root Cause:** The `get_all_permissions_list()` RPC function was missing from the database, causing the permissions dialog to fail loading available permissions.

**Solution:**
- Created migration: `supabase/migrations/20251125000001_fix_get_all_permissions_list.sql`
- This creates the required RPC function that returns all active permissions
- UserPermissionOverrideDialog.tsx uses this function to populate the permissions dropdown

---

### 2. **Tab "Email đã đặt lịch" Not Showing** (Email đã đặt lịch không hiển thị)
**Problem:** The "Email đã đặt lịch" tab in Dashboard is not visible even for admin users.

**Root Cause:** The permission `email_automation.scheduled.view` was not granted to admin roles (super_admin, hr_admin, admin).

**Where the tab is:** Dashboard → Tabs (next to "Talent Pool" tab)

**Code location:**
- File: `src/pages/Dashboard.tsx` (line 619-621)
- Condition: `can.viewEmailAutomation()` which checks `email_automation.scheduled.view`

**Solution:**
- Created migration: `supabase/migrations/20251126000000_ensure_email_automation_permissions.sql`
- This migration:
  - Recreates email_automation permissions if missing
  - Grants all email_automation permissions to super_admin, hr_admin, admin roles
  - Verifies permissions are correctly configured

---

## How to Apply Fixes

### Option 1: Using provided script (Recommended)
```bash
export DATABASE_URL='your_database_url_here'
bash run-permissions-migration.sh
```

### Option 2: Using npx supabase
```bash
npx supabase db push
```

### Option 3: Run migrations directly
```bash
# Fix 1: Personal permissions
psql "$DATABASE_URL" -f supabase/migrations/20251125000001_fix_get_all_permissions_list.sql

# Fix 2: Email đã đặt lịch tab
psql "$DATABASE_URL" -f supabase/migrations/20251126000000_ensure_email_automation_permissions.sql
```

---

## Verification Steps

### Personal Permissions Fix:
1. Go to User Management (Quản lý người dùng)
2. Click on any user's permission icon (UserCog icon)
3. Go to "Thêm quyền mới" tab
4. The permission dropdown should now load correctly
5. Grant/revoke permissions and verify they are saved
6. Reload the page and verify permissions persist

### Email đã đặt lịch Tab Fix:
1. **Refresh the browser** (Ctrl + F5) to clear cache
2. Go to Dashboard page
3. You should now see 3 tabs:
   - ✅ Ứng viên (Candidates)
   - ✅ Talent Pool
   - ✅ **Email đã đặt lịch** ← This tab should now be visible!
4. Click on the "Email đã đặt lịch" tab
5. You should see the ScheduledEmailManagement component

**Important:** If the tab still doesn't show:
1. Check browser console for errors
2. Verify your user has admin role (super_admin, hr_admin, or admin)
3. Log out and log back in to refresh permissions
4. Check database: Run verification query below

---

## Database Verification

To verify permissions are correctly configured:

```sql
-- Check if permissions exist
SELECT code, path, is_active
FROM permissions
WHERE code LIKE 'email_automation%'
ORDER BY path;

-- Check if permissions are granted to super_admin
SELECT r.code as role, p.code as permission, rp.granted
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE r.code = 'super_admin'
AND p.code LIKE 'email_automation%';
```

Expected results:
- At least 7 email_automation permissions should exist
- All should be granted (granted = true) to super_admin

---

## Files Modified/Created

### Personal Permissions Fix:
- ✅ `supabase/migrations/20251125000001_fix_get_all_permissions_list.sql` (already existed)

### Email đã đặt lịch Tab Fix:
- ✅ `supabase/migrations/20251126000000_ensure_email_automation_permissions.sql` (new)

### Helper Files:
- ✅ `run-permissions-migration.sh` (updated to run both migrations)
- ✅ `FIXES_SUMMARY.md` (this file)

---

**Last Updated:** 2025-11-26
**Author:** Claude (AI Assistant)
