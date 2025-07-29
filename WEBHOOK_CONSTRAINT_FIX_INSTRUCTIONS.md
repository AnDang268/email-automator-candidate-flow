# Webhook Queue Constraint Fix

## Problem
You're seeing this error in Vietnamese:
```
Lỗi cập nhật
Chi tiết lỗi: new row for relation "webhook_queue" 
violates check constraint "webhook_queue_operation_check"
```

This happens when updating candidate application statuses because the database constraint doesn't allow all the email operations used by your system.

## Solution

### Option 1: Apply via Supabase Dashboard (Recommended)

1. Go to your **Supabase Dashboard**
2. Navigate to **SQL Editor**
3. Copy the entire content from `WEBHOOK_QUEUE_CONSTRAINT_FIX.sql`
4. Paste it into the SQL Editor
5. Click **Run** to execute

### Option 2: Apply as Migration (If you have Supabase CLI)

```bash
# If you have access to Supabase CLI and Docker
npx supabase db push
```

The migration file `supabase/migrations/20250131120000_fix_webhook_constraint_comprehensive.sql` has been created and will be applied.

## What This Fix Does

1. **Removes the restrictive constraint** that only allowed 4 operations
2. **Increases column size** from varchar(50) to varchar(100) 
3. **Adds all 9 operations** used in your system:
   - `INSERT`, `UPDATE`, `DELETE` (standard operations)
   - `SEND_EMAIL` (general emails)
   - `SEND_ACTIVATION_EMAIL` (user activation)
   - `SEND_PASSWORD_RESET` (password resets)
   - `SEND_FORGOT_PASSWORD` (forgot password)
   - `SEND_PASSWORD` (temporary passwords)
   - `SEND_WELCOME` (welcome emails)

## After Applying the Fix

✅ Candidate status updates will work without errors  
✅ All email automation will function properly  
✅ No more constraint violation errors  
✅ Better performance with added indexes  

## Test the Fix

1. Try updating a candidate's application status
2. The Vietnamese error should no longer appear
3. Check that emails are being sent properly

## Files Created

- `WEBHOOK_QUEUE_CONSTRAINT_FIX.sql` - Complete fix script for Supabase SQL Editor
- `supabase/migrations/20250131120000_fix_webhook_constraint_comprehensive.sql` - Migration file

Choose the method that works best for your setup!