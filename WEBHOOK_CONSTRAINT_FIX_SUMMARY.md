# Webhook Constraint Fix Summary

## Problem
The system is showing a Vietnamese error message:
```
Lỗi cập nhật
Chi tiết lỗi: new row for relation "webhook_queue"
violates check constraint "webhook_queue_operation_check"
```

**English Translation**: "Update Error - Details: new row for relation 'webhook_queue' violates check constraint 'webhook_queue_operation_check'"

## Root Cause
The `webhook_queue_operation_check` constraint was not comprehensive enough. It was missing some operations that are being used in the system:

### Current Constraint (Incomplete)
The constraint from migration `20250729035100-webhook-fixes.sql` only allowed:
- 'INSERT', 'UPDATE', 'DELETE'
- 'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 'SEND_FORGOT_PASSWORD'

### Missing Operations Found in Codebase
- 'SEND_PASSWORD' (used in multiple migrations)
- 'SEND_WELCOME' (used in multiple migrations)

## Solution
Updated the constraint to include ALL operations currently used in the system.

### Files Created for Fix
1. **`webhook_constraint_quick_fix.sql`** - Simple SQL script to run directly
2. **`fix_webhook_constraint_complete.sql`** - Comprehensive SQL with testing
3. **`fix_webhook_constraint.js`** - Node.js script using Supabase client
4. **`supabase/migrations/20250131180000_fix_webhook_constraint_final.sql`** - Migration file

### New Comprehensive Constraint
```sql
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 'UPDATE', 'DELETE',
    'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
    'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
));
```

## How to Apply the Fix

### Option 1: Direct SQL Execution
If you have direct database access:
```bash
psql "$DATABASE_URL" -f webhook_constraint_quick_fix.sql
```

### Option 2: Supabase CLI Migration
```bash
cd /workspace
npx supabase db push --linked
```

### Option 3: Node.js Script
```bash
cd /workspace
node fix_webhook_constraint.js
```

### Option 4: Manual Execution
Copy and paste the SQL from `webhook_constraint_quick_fix.sql` into your database query tool.

## Verification
After applying the fix, the constraint should allow all these operations:
- ✅ INSERT, UPDATE, DELETE
- ✅ SEND_EMAIL
- ✅ SEND_ACTIVATION_EMAIL  
- ✅ SEND_PASSWORD_RESET
- ✅ SEND_FORGOT_PASSWORD
- ✅ SEND_PASSWORD
- ✅ SEND_WELCOME

## Prevention
To prevent this issue in the future:
1. Always update the constraint when adding new operations
2. Test all operations before deployment
3. Keep a comprehensive list of all allowed operations
4. Review the constraint in code reviews when adding new email functionality

## Related Files
- `/workspace/supabase/functions/process-email-automation/index.ts` - Processes webhook operations
- Multiple migration files containing webhook_queue insertions
- Various migrations that attempted to fix this constraint previously

The fix ensures that the Vietnamese error message will no longer appear when the system tries to insert webhook queue entries with any of the operations currently used in the codebase.