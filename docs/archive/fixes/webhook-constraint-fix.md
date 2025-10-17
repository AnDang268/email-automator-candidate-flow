# 🔧 Webhook Constraint Fix - Complete Solution

## 🚨 Problem Description

**Error message:**
```
Lỗi cập nhật
Chi tiết lỗi: new row for relation "webhook_queue" 
violates check constraint "webhook_queue_operation_check"
```

## 🔍 Root Cause

The `webhook_queue` table constraint only allows limited operations:
- `INSERT`, `UPDATE`, `DELETE`, `SEND_EMAIL`

But the system uses additional operations:
- `SEND_ACTIVATION_EMAIL` ❌
- `SEND_PASSWORD_RESET` ❌ 
- `SEND_FORGOT_PASSWORD` ❌
- `SEND_PASSWORD` ❌
- `SEND_WELCOME` ❌

**Additional issues:**
- Column length too short (VARCHAR(20) vs longer operation names)
- Missing operations in constraint definition

## ✅ Solution Methods

### Method 1: Apply Migration (Recommended)

Migration file already exists: `supabase/migrations/20250131024500_fix_webhook_operations_complete.sql`

```bash
# Deploy via GitHub Actions or CLI
npx supabase db push
```

### Method 2: Manual SQL (Quick Fix)

Execute in [Supabase SQL Editor](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql):

```sql
-- Fix webhook_queue constraint issues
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

-- Add performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation 
ON public.webhook_queue (operation);

CREATE INDEX IF NOT EXISTS idx_webhook_queue_status 
ON public.webhook_queue (status);
```

### Method 3: Supabase Dashboard

1. Go to Database → Schema
2. Find `webhook_queue` table
3. Edit `operation` column:
   - Change type to `VARCHAR(100)`
   - Update constraint to include all operations

## 🧪 Verification

### Test the Fix:

```sql
-- Check constraint exists
SELECT conname, consrc 
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

-- Test insertion
INSERT INTO webhook_queue (operation, payload, status) 
VALUES ('SEND_ACTIVATION_EMAIL', '{}', 'pending');

-- Check recent webhook entries
SELECT * FROM webhook_queue 
ORDER BY created_at DESC LIMIT 10;
```

### Application Test:
1. Update candidate status in UI
2. Verify no "Lỗi cập nhật" error appears
3. Check emails are being sent properly

## 📊 Expected Results

After applying the fix:
- ✅ Candidate status updates work without errors
- ✅ All email automation functions properly
- ✅ Webhook queue entries created successfully
- ✅ No more constraint violation errors
- ✅ Better performance with indexes

## 🔗 Related Operations

The fix enables these email operations:
- `SEND_EMAIL` - General emails
- `SEND_ACTIVATION_EMAIL` - User activation
- `SEND_PASSWORD_RESET` - Password resets
- `SEND_FORGOT_PASSWORD` - Forgot password
- `SEND_PASSWORD` - Temporary passwords
- `SEND_WELCOME` - Welcome emails

## 🚨 Rollback

If issues occur:

```sql
-- Emergency rollback
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT webhook_queue_operation_check;

ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL'));
```

## 📞 Support

Related files:
- `FINAL_WEBHOOK_CONSTRAINT_FIX.sql` - Complete SQL script
- `webhook_constraint_fix_final.sql` - Alternative version
- `supabase/migrations/20250131024500_fix_webhook_operations_complete.sql` - Migration

---

**🎯 Result: All email operations work without constraint violations**