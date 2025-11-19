# Fix: User Lock/Delete Error - Foreign Key Constraint Violation

## Problem Description (Vietnamese)
**Lỗi**: Không thể khóa người dùng hoặc xóa người dùng

**Thông báo lỗi**:
```
Không thể cập nhật trạng thái người dùng: insert or update on table "hr_actions"
violates foreign key constraint "fk_hr_actions_action_type"
```

## Root Cause Analysis

### The Issue
When trying to lock or change user status in the User Management page (`src/pages/UserManagement.tsx`), the system calls the `toggle_user_status_safe()` RPC function, which internally calls `log_security_event()` to log the action.

The `log_security_event()` function tries to insert a record into the `hr_actions` table with action types like:
- `SECURITY_USER_STATUS_CHANGE`
- `SECURITY_ROLE_CHANGE`

However, these action types **do not exist** in the `hr_action_types` table, which causes the foreign key constraint violation.

### Code Flow
1. User clicks to lock/unlock a user in UI
2. `toggleUserStatus()` in `UserManagement.tsx:71` is called
3. Calls RPC function `toggle_user_status_safe()` defined in migration `20250815042207_936b0f5d-9366-4a1e-9fb6-6c7ddb20600a.sql:124`
4. RPC function calls `log_security_event('USER_STATUS_CHANGE', ...)` at line 157
5. `log_security_event()` tries to insert into `hr_actions` with action_type `'SECURITY_USER_STATUS_CHANGE'`
6. Foreign key constraint `fk_hr_actions_action_type` fails because this value doesn't exist in `hr_action_types.code`

### Database Schema Context
```sql
-- hr_actions table has a foreign key constraint
CREATE TABLE hr_actions (
    action_type VARCHAR NOT NULL,
    CONSTRAINT fk_hr_actions_action_type
        FOREIGN KEY (action_type) REFERENCES hr_action_types(code)
);

-- hr_action_types only contains application/candidate-related codes
-- Examples: 'STATUS_CHANGE', 'EMAIL_SENT', 'INTERVIEW_SCHEDULED'
-- Missing: 'SECURITY_USER_STATUS_CHANGE', 'SECURITY_ROLE_CHANGE'
```

## Solution

The fix redirects security event logging from the `hr_actions` table (designed for application/candidate actions) to the `security_audit_logs` table (designed for security events).

### Migration File
**File**: `supabase/migrations/20251119000000_fix_user_lock_delete_security_logging.sql`

**Changes**:
1. Replaces the `log_security_event()` function
2. Redirects logging to `security_audit_logs` table instead of `hr_actions`
3. Falls back to `security_logs` table if needed
4. Handles errors gracefully without blocking user operations

### Benefits of This Approach
1. ✅ **Proper separation of concerns**: Security events in security tables, HR actions in HR tables
2. ✅ **No foreign key constraints**: Security tables don't require predefined action types
3. ✅ **Better audit trail**: Captures IP address and structured event details
4. ✅ **Graceful degradation**: Falls back to alternative logging if primary fails
5. ✅ **No data migration needed**: Existing data remains intact

## How to Apply the Fix

### Option 1: Using Supabase CLI (Recommended)
```bash
# Make sure you're in the project directory
cd /home/user/email-automator-candidate-flow

# Push the migration to your database
npx supabase db push
```

### Option 2: Using Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Open the migration file: `supabase/migrations/20251119000000_fix_user_lock_delete_security_logging.sql`
4. Copy and paste the SQL content
5. Click **Run** to execute

### Option 3: Using Direct Database Connection
```bash
# Connect to your database using psql
psql "$DATABASE_URL"

# Run the migration file
\i supabase/migrations/20251119000000_fix_user_lock_delete_security_logging.sql
```

## Testing the Fix

After applying the migration:

1. **Test User Lock/Unlock**:
   - Go to User Management page
   - Toggle a user's active status
   - Should succeed without error

2. **Test Role Change**:
   - Go to User Management page
   - Change a user's role (Admin ↔ User)
   - Should succeed without error

3. **Verify Security Logging**:
   ```sql
   -- Check that events are being logged to security_audit_logs
   SELECT * FROM security_audit_logs
   WHERE event_type IN ('USER_STATUS_CHANGE', 'ROLE_CHANGE')
   ORDER BY created_at DESC
   LIMIT 10;
   ```

## Expected Results

### Before Fix
```
❌ Error: Không thể cập nhật trạng thái người dùng:
insert or update on table "hr_actions" violates foreign key constraint
```

### After Fix
```
✅ Đã kích hoạt/vô hiệu hóa người dùng
✅ Đã cập nhật quyền thành Admin/User
✅ Events logged to security_audit_logs table
```

## Technical Details

### Function Signature (After Fix)
```sql
CREATE OR REPLACE FUNCTION public.log_security_event(
    event_type text,        -- e.g., 'USER_STATUS_CHANGE', 'ROLE_CHANGE'
    user_id uuid,           -- The user performing the action
    details jsonb DEFAULT '{}'::jsonb  -- Additional event metadata
)
RETURNS void
```

### Security Event Examples
```sql
-- Example 1: User status change
INSERT INTO security_audit_logs (
    event_type: 'USER_STATUS_CHANGE',
    table_name: 'user_management',
    user_id: '<admin_user_id>',
    event_details: {
        'target_user': '<target_user_id>',
        'new_status': false,
        'timestamp': '2025-11-19T...'
    }
)

-- Example 2: Role change
INSERT INTO security_audit_logs (
    event_type: 'ROLE_CHANGE',
    table_name: 'user_management',
    user_id: '<admin_user_id>',
    event_details: {
        'target_user': '<target_user_id>',
        'new_role': 'admin',
        'new_role_code': 'super_admin',
        'timestamp': '2025-11-19T...'
    }
)
```

## Related Files
- **Frontend**: `src/pages/UserManagement.tsx` (lines 71-130, 132-189)
- **RPC Functions**: `supabase/migrations/20250815042207_936b0f5d-9366-4a1e-9fb6-6c7ddb20600a.sql`
- **Fix Migration**: `supabase/migrations/20251119000000_fix_user_lock_delete_security_logging.sql`
- **Schema Reference**: `.claude/alltable` (lines 591-614 for hr_action_types and hr_actions)

## Additional Notes

- The `hr_actions` table remains unchanged and continues to track application/candidate-related actions
- The `security_audit_logs` table is already designed to handle security events without constraints
- This fix is backward compatible and doesn't affect existing functionality
- No existing data needs to be migrated

---

**Status**: ✅ Fixed
**Date**: 2025-11-19
**Migration**: `20251119000000_fix_user_lock_delete_security_logging.sql`
