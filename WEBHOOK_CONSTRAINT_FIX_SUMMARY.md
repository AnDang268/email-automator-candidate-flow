# 🔧 Webhook Constraint Fix Summary

## ❌ Problem
The Vietnamese error "violates check constraint webhook_queue_operation_check" occurs when the system tries to insert webhook operations that are not allowed by the current database constraint.

### Root Cause
The current constraint in migration `20250729035100-webhook-fixes.sql` only allows these operations:
- `INSERT`, `UPDATE`, `DELETE`
- `SEND_EMAIL`, `SEND_ACTIVATION_EMAIL`, `SEND_PASSWORD_RESET`, `SEND_FORGOT_PASSWORD`

**But** the system is trying to use additional operations:
- `SEND_PASSWORD` (temporary password emails for new users)
- `SEND_WELCOME` (welcome emails with activation/password info)

## ✅ Solution

### 1. New Migration Created
File: `supabase/migrations/20250131000005_fix_webhook_constraint_complete.sql`

This migration:
- Drops the restrictive constraint
- Ensures the operation column can handle up to 100 characters
- Adds a comprehensive constraint that includes **ALL 9 operations**

### 2. Quick Fix Script Created  
File: `apply_webhook_constraint_fix.sh`

Run this script to apply the fix immediately:
```bash
./apply_webhook_constraint_fix.sh
```

### 3. Complete List of Allowed Operations
After applying the fix, these operations will be allowed:
1. `INSERT` - Database insert operations
2. `UPDATE` - Database update operations  
3. `DELETE` - Database delete operations
4. `SEND_EMAIL` - General email sending
5. `SEND_ACTIVATION_EMAIL` - User activation emails
6. `SEND_PASSWORD_RESET` - Password reset emails
7. `SEND_FORGOT_PASSWORD` - Forgot password emails
8. `SEND_PASSWORD` - **Newly added**: Temporary password emails
9. `SEND_WELCOME` - **Newly added**: Welcome emails

## 🎯 Expected Result
- ✅ No more Vietnamese constraint violation errors
- ✅ All email automation operations will work properly
- ✅ Candidate status updates will work without errors
- ✅ System can handle temporary password and welcome email operations

## 🚀 How to Apply

### Option 1: Run the Script (Recommended)
```bash
# Set your database URL
export DATABASE_URL="your_database_connection_string"

# Run the fix
./apply_webhook_constraint_fix.sh
```

### Option 2: Apply the Migration
If using Supabase migrations:
```bash
supabase db reset  # or supabase db push
```

## 📋 Verification
After applying the fix, verify it worked by checking the constraint:
```sql
SELECT conname, consrc 
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';
```

You should see all 9 operations listed in the constraint definition.

---

**Note**: This fix is comprehensive and should resolve the recurring Vietnamese error permanently by ensuring all email automation operations are properly allowed by the database constraint.