# Fix for Webhook Constraint Violation Error

## Problem Description

The error shown in your image indicates a **webhook constraint violation**:
```
Lỗi cập nhật
Chủ nên thử lại, xem biểu queue rồi fix constraint "webhook_queue_operation_check"
violates check constraint "webhook_queue_operation_check"
```

## Root Cause Analysis

After analyzing your codebase, I found that the `webhook_queue` table has a constraint that only allows certain operations, but your system is trying to use operations that aren't included in the constraint.

**Currently allowed operations in constraint:**
- `INSERT`, `UPDATE`, `DELETE`, `SEND_EMAIL`

**But your system actually uses these operations:**
1. `SEND_EMAIL` ✅
2. `SEND_ACTIVATION_EMAIL` ❌ (Missing from constraint)  
3. `SEND_PASSWORD_RESET` ❌ (Missing from constraint)
4. `SEND_FORGOT_PASSWORD` ❌ (Missing from constraint) 
5. `SEND_PASSWORD` ❌ (Missing from constraint)
6. `SEND_WELCOME` ❌ (Missing from constraint)

## Solution

### Option 1: Apply the New Migration (Recommended)

The migration file `supabase/migrations/20250131024500_fix_webhook_operations_complete.sql` contains the comprehensive fix, but it may not have been applied to your database yet.

**Steps:**
1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the content from `FINAL_WEBHOOK_CONSTRAINT_FIX.sql` 
4. Click **Run** to execute the script

### Option 2: Quick Manual Fix

If you need a quick fix, run this SQL in your Supabase SQL Editor:

```sql
-- Drop existing constraint
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Increase column length
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Add comprehensive constraint with ALL operations
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
    'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
));
```

### Option 3: Use Supabase CLI

If you have Supabase CLI set up:

```bash
# Apply all pending migrations
npx supabase db push

# Or reset and apply all migrations
npx supabase db reset
```

## Verification

After applying the fix, verify it worked:

1. **Check the constraint:**
   ```sql
   SELECT conname, consrc 
   FROM pg_constraint 
   WHERE conname = 'webhook_queue_operation_check';
   ```

2. **Test the application:**
   - Try updating a candidate's status again
   - The "Lỗi cập nhật" error should be gone
   - Check that emails are being queued and sent

3. **Check webhook queue:**
   ```sql
   SELECT * FROM webhook_queue 
   ORDER BY created_at DESC LIMIT 10;
   ```

## What Was Wrong

The issue occurred because:

1. **Incomplete constraint:** The original constraint was created without including all operations used in your email automation system
2. **Column length:** The `operation` column was too short (VARCHAR(20)) for longer operation names like `SEND_ACTIVATION_EMAIL`
3. **Missing operations:** Your trigger functions and email automation create webhook entries with operations that weren't allowed by the constraint

## Files That Use These Operations

The missing operations are used in these parts of your system:

- `SEND_ACTIVATION_EMAIL`: User activation emails
- `SEND_PASSWORD_RESET`: Password reset functionality  
- `SEND_FORGOT_PASSWORD`: Forgot password emails
- `SEND_PASSWORD`: Temporary password emails
- `SEND_WELCOME`: Welcome emails for new users

## Expected Behavior After Fix

1. ✅ Candidate status updates work without errors
2. ✅ Webhook queue entries are created successfully  
3. ✅ Email automation triggers properly
4. ✅ All email types (activation, password reset, etc.) work
5. ✅ No more constraint violation errors

## Prevention

To prevent this issue in the future:

1. **Always test migrations** in a staging environment first
2. **Review constraints** when adding new operations
3. **Use comprehensive testing** for database changes
4. **Monitor webhook queue** for processing errors

## Support Files

- `FINAL_WEBHOOK_CONSTRAINT_FIX.sql` - Complete fix with testing
- `webhook_constraint_fix_final.sql` - Alternative version
- `supabase/migrations/20250131024500_fix_webhook_operations_complete.sql` - Migration file

Choose the method that works best for your setup. The comprehensive SQL script includes testing to ensure everything works correctly.