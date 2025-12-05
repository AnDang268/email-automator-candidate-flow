# 🔧 Fix Instructions - Email Auto-Send & Permission Errors

## Issues Addressed

1. ❌ **Email Auto-Send Issue**: Scheduled emails stuck in "Chờ gửi" (waiting to send) status
2. ❌ **Permission Error**: "Không thể tải danh sách quyền có nhãn" (Cannot load list of labeled permissions)

## Root Causes Identified

### 1. Email Auto-Send Issue
**Problem**: Emails with `NULL` retry_count were being skipped by the worker query.

**Fix**: Modified query to handle NULL retry_count:
```sql
AND (nq.retry_count IS NULL OR nq.retry_count < v_max_retries)
```

### 2. Permission Loading Error
**Problem**: Missing RPC functions in the database:
- `get_user_permission_overrides()`
- `get_all_permissions_list()`

---

## 🚀 How to Apply the Fixes

### Step 1: Open Supabase SQL Editor

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project: **gfsokdunlgahmjdarwaf**
3. Navigate to **SQL Editor** in the left sidebar

### Step 2: Run the Fix Script

1. Open the file **`APPLY_FIXES.sql`** (in the root of this project)
2. Copy the entire content
3. Paste it into the Supabase SQL Editor
4. Click **Run** button (or press Ctrl+Enter)

### Step 3: Verify the Fixes

After running the script, you should see:
- ✅ Success message in the output
- ✅ Count of stuck emails that will now be processed
- ✅ Count of permissions loaded

### Step 4: Test the Application

1. **Refresh your browser** to clear any cached errors
2. **HR Management Page** - Check that:
   - Scheduled emails in "Chờ gửi" status start sending automatically
   - No more stuck emails
3. **User Management Page** - Check that:
   - No error "Không thể tải danh sách quyền có nhãn"
   - Permission dialog loads successfully
   - Can view and manage user permissions

---

## 📋 Functions Created

### Email Auto-Send Functions
- `get_due_scheduled_emails(p_batch_size)` - Retrieves emails due to send (with NULL retry_count fix)
- `update_email_send_status(p_email_id, p_success, p_error_message)` - Updates email status after send attempt

### Permission Management Functions
- `get_user_permission_overrides(p_user_id)` - Returns list of user permission overrides
- `get_all_permissions_list()` - Returns all active permissions
- `grant_user_permission(...)` - Grant or revoke individual permission
- `remove_user_permission_override(...)` - Remove permission override
- `get_user_permissions_with_override(p_user_id)` - Get merged permissions (role + overrides)
- `bulk_grant_user_permissions(...)` - Bulk grant/revoke operations

---

## ✅ Checklist

- [ ] Run `APPLY_FIXES.sql` in Supabase SQL Editor
- [ ] Verify success message appears
- [ ] Refresh browser
- [ ] Test HR Management - emails auto-send
- [ ] Test User Management - permissions load

---

## 📝 Summary

**Both issues are now fixed!** After running `APPLY_FIXES.sql`:

1. ✅ Emails will auto-send
2. ✅ Permission management dialog will work
3. ✅ No more errors

**Total time to fix**: ~2 minutes (just run the SQL script!)
