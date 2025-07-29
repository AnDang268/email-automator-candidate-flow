# Webhook Error Fix - webhook_queue operation_check Constraint

## Problem Description

The application is showing a webhook error related to the `webhook_queue.operation_check` constraint. This error occurs because:

1. **Check Constraint Issue**: The current constraint only allows `('INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL')` operations, but the code is trying to use additional operations like:
   - `SEND_ACTIVATION_EMAIL`
   - `SEND_PASSWORD_RESET` 
   - `SEND_FORGOT_PASSWORD`

2. **Column Length Issue**: The `operation` column is defined as `VARCHAR(20)` but some operation names are longer (e.g., `SEND_ACTIVATION_EMAIL` is 19 characters).

## Root Cause

Looking at the code in `supabase/functions/process-email-automation/index.ts`, the webhook processor expects these operations:

```typescript
const shouldProcessEmail = (
  (webhook.table_name === 'applications' && webhook.operation === 'UPDATE') ||
  (webhook.table_name === 'email_automation' && webhook.operation === 'SEND_EMAIL') ||
  webhook.operation === 'SEND_ACTIVATION_EMAIL' ||
  webhook.operation === 'SEND_PASSWORD_RESET' ||
  webhook.operation === 'SEND_FORGOT_PASSWORD'
);
```

But the database constraint in migration `20250723062807` only allows:
```sql
CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL'))
```

## Solution

### Option 1: Apply the Migration (Recommended)

Run the comprehensive migration file that fixes both issues:

```bash
# Apply the migration through Supabase CLI
npx supabase db push

# Or apply the SQL directly in Supabase Dashboard > SQL Editor
```

The migration file `supabase/migrations/20250729035100-webhook-fixes.sql` contains:

1. Drops the existing constraint
2. Increases column length from `VARCHAR(20)` to `VARCHAR(50)`
3. Adds updated constraint with all required operations
4. Adds performance indexes

### Option 2: Manual SQL Execution

If you can't run migrations, execute this SQL in the Supabase Dashboard > SQL Editor:

```sql
-- Fix webhook_queue issues
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(50);

ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL',
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD'
));
```

### Option 3: Through Supabase Dashboard

1. Go to Supabase Dashboard
2. Navigate to Database > Schema
3. Find the `webhook_queue` table
4. Edit the `operation` column constraint
5. Remove the old constraint and add the new one

## Verification

After applying the fix, you should see:

1. No more webhook constraint errors in the application
2. Email automation working properly
3. Webhook queue processing successfully

## Files Modified

- `supabase/migrations/20250729035100-webhook-fixes.sql` - Comprehensive fix
- `fix-webhook-constraint.sql` - Standalone SQL file for manual execution

## Related Code Files

- `supabase/functions/process-email-automation/index.ts` - Webhook processor
- `supabase/migrations/20250725014107-a9d25c54-8fc3-407f-92e6-6badb0fa4c72.sql` - Password reset functions
- `supabase/migrations/20250724023635-275682ea-f7ab-4b46-8a28-01fba36d1efd.sql` - Activation email functions