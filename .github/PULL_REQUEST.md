# Fix: Enable "Email đã đặt lịch" Tab & Personal Permissions

## 📝 Summary

This PR fixes two critical permission-related issues:

### 1. 🔧 Personal Permissions Dialog Not Loading

- **Issue:** Permission dropdown doesn't load when editing user permissions
- **Root Cause:** Missing `get_all_permissions_list()` RPC function
- **Fix:** Migration `20251125000001` creates the required RPC function

### 2. 📧 "Email đã đặt lịch" Tab Not Visible

- **Issue:** Tab doesn't appear in Dashboard even for admin users
- **Root Cause:** `email_automation.scheduled.view` permission not granted
- **Fix:** Migration `20251126000000` creates and grants email_automation permissions

## ✅ Solution

### New Migration

- `supabase/migrations/20251126000000_ensure_email_automation_permissions.sql`
  - Creates email_automation module + 6 sub-permissions
  - Grants all to super_admin, hr_admin, admin roles
  - Includes verification queries

### Updated Files

- `run-permissions-migration.sh` - Runs both migrations + verification
- `FIXES_SUMMARY.md` - Complete documentation

### Reverted Files

- Reverted src/types/database.ts, candidateService.ts, CandidatesManager.tsx
- Reason: User wanted TAB (already exists in code), not a new COLUMN

## 🧪 Test Plan

### 1. Run Migrations

```bash
export DATABASE_URL='your_url'
bash run-permissions-migration.sh
```

### 2. Test Personal Permissions

- [ ] Go to User Management
- [ ] Click user's permission icon (UserCog)
- [ ] Tab "Thêm quyền mới" → Dropdown should load
- [ ] Grant/revoke permissions and verify they persist

### 3. Test Email Tab

- [ ] Refresh browser (Ctrl + F5)
- [ ] Log out and log back in
- [ ] Go to Dashboard
- [ ] Verify 3 tabs: Ứng viên, Talent Pool, **Email đã đặt lịch** ✅
- [ ] Click "Email đã đặt lịch" tab
- [ ] Component should load

### 4. Verify Database

```sql
-- Should return 7 permissions
SELECT code FROM permissions WHERE code LIKE 'email_automation%';

-- Should return 7 for super_admin
SELECT COUNT(*) FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin' AND p.code LIKE 'email_automation%' AND rp.granted = true;
```

## 📦 Files Changed

**New:**

- ✅ supabase/migrations/20251126000000_ensure_email_automation_permissions.sql

**Modified:**

- ✅ FIXES_SUMMARY.md
- ✅ run-permissions-migration.sh

**Reverted to 416be73:**

- ✅ src/types/database.ts
- ✅ src/services/candidateService.ts
- ✅ src/components/CandidatesManager.tsx

## 🔗 Code Locations

**Personal Permissions:**

- UserPermissionOverrideDialog.tsx:122 - Calls get_all_permissions_list()

**Email Tab:**

- Dashboard.tsx:619-621 - Conditional rendering
- usePermissions.tsx:642 - viewEmailAutomation() check
- usePermissions.tsx:254 - Default permission value

## 📚 Additional Notes

- Migrations are idempotent (can run multiple times)
- Users must refresh browser after deployment
- May need to log out/log in to refresh permissions
- Low deployment risk - only adds permissions

---

**Testing:** ✅ Ready  
**Risk:** Low  
**Deployment:** Run migration script
