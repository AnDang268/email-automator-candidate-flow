# Bug Fixes Summary

## Issues Fixed

### 1. **Personal Permissions Not Saving** (Quyền cá nhân)
**Problem:** When editing user personal permissions, checkboxes don't stay ticked after saving.

**Root Cause:** The `get_all_permissions_list()` RPC function was missing from the database, causing the permissions dialog to fail loading available permissions.

**Solution:**
- Created migration: `supabase/migrations/20251125000001_fix_get_all_permissions_list.sql`
- This creates the required RPC function that returns all active permissions
- UserPermissionOverrideDialog.tsx uses this function to populate the permissions dropdown

**How to Apply:**
```bash
# Option 1: Using the provided script
export DATABASE_URL='your_database_url_here'
bash run-permissions-migration.sh

# Option 2: Using npx supabase
npx supabase db push

# Option 3: Run migration directly
psql "$DATABASE_URL" -f supabase/migrations/20251125000001_fix_get_all_permissions_list.sql
```

**Verification:**
1. Go to User Management (Quản lý người dùng)
2. Click on user permissions icon (UserCog icon)
3. Go to "Thêm quyền mới" tab
4. The permission dropdown should now load correctly
5. Grant/revoke permissions and verify they are saved

---

### 2. **Missing "Email đã đặt lịch" Column in Candidate List**
**Problem:** The candidate list (Danh sách ứng viên) doesn't show scheduled emails.

**Root Cause:** The UI wasn't querying or displaying scheduled email information from the `notification_queue` table.

**Solution:**
Updated 3 files:

1. **src/types/database.ts**
   - Added `scheduled_email` field to `CandidateWithApplication` interface
   - Includes: id, scheduled_send_time, status, template_code, notification_type

2. **src/services/candidateService.ts**
   - Updated `getCandidatesWithApplicationsPaginated()` to join with `notification_queue`
   - Filters for PENDING notifications
   - Returns the earliest scheduled email for each candidate

3. **src/components/CandidatesManager.tsx**
   - Added "Email đã đặt lịch" column header
   - Displays:
     - Scheduled date (in blue)
     - Scheduled time
     - Template code (if available)
   - Shows "-" if no scheduled email

**Verification:**
1. Go to Candidate List (Danh sách ứng viên)
2. You should now see a new column "Email đã đặt lịch"
3. For candidates with scheduled emails, you'll see:
   - Date in blue
   - Time below it
   - Template code (e.g., TEMPLATE_INTERVIEW_INVITATION)
4. For candidates without scheduled emails, you'll see "-"

---

## Technical Details

### Database Schema
```sql
-- notification_queue table structure (relevant fields)
CREATE TABLE notification_queue (
  id UUID,
  candidate_id UUID,  -- Links to candidates table
  scheduled_send_time TIMESTAMPTZ,
  status VARCHAR(20),  -- PENDING, SENT, FAILED, CANCELLED
  template_code TEXT,
  notification_type TEXT,
  recipient_email TEXT,
  ...
);
```

### Query Changes
```typescript
// Before: Simple join
candidates!candidate_id (*)

// After: Join with notification_queue
candidates!candidate_id (
  *,
  notification_queue!candidate_id (
    id,
    scheduled_send_time,
    status,
    template_code,
    notification_type
  )
)
```

### Data Processing
- Filters notifications with `status = 'PENDING'`
- Sorts by `scheduled_send_time` ASC to get the earliest
- Returns only one scheduled email per candidate (the next one to be sent)

---

## Files Modified

### Permissions Fix:
- ✅ `supabase/migrations/20251125000001_fix_get_all_permissions_list.sql` (already exists)
- ✅ `run-permissions-migration.sh` (new helper script)

### Scheduled Email Display:
- ✅ `src/types/database.ts`
- ✅ `src/services/candidateService.ts`
- ✅ `src/components/CandidatesManager.tsx`

---

## Testing Checklist

### Personal Permissions:
- [ ] Run the migration script
- [ ] Open User Management page
- [ ] Click on any user's permission icon
- [ ] Navigate to "Thêm quyền mới" tab
- [ ] Verify permissions dropdown loads
- [ ] Grant a permission and save
- [ ] Reload and verify the permission is still checked
- [ ] Remove a permission and save
- [ ] Reload and verify the permission is removed

### Scheduled Emails:
- [ ] Open Candidate List page
- [ ] Verify "Email đã đặt lịch" column is visible
- [ ] Create a test scheduled email for a candidate
- [ ] Refresh the candidate list
- [ ] Verify the scheduled email appears in the new column
- [ ] Check the date, time, and template code are correct

---

## Rollback Instructions

If you need to rollback:

### Permissions Migration:
```sql
-- Drop the function
DROP FUNCTION IF EXISTS get_all_permissions_list();
```

### Scheduled Email Display:
```bash
# Revert the 3 files using git:
git checkout HEAD -- src/types/database.ts
git checkout HEAD -- src/services/candidateService.ts
git checkout HEAD -- src/components/CandidatesManager.tsx
```

---

## Support

If you encounter any issues:
1. Check browser console for errors
2. Verify DATABASE_URL is correct
3. Ensure all migrations are applied
4. Check Supabase logs for RPC function errors
5. Verify notification_queue table has data

---

**Last Updated:** 2025-11-26
**Author:** Claude (AI Assistant)
