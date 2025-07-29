# URGENT: Webhook Error Fix Required

## Error Description
The error shown in your image indicates a database constraint violation:
```
"webhook_queue_operation_check" constraint violation
```

This happens because your database constraint is more restrictive than what your application code expects.

## IMMEDIATE FIX - Execute This SQL

**Option 1: Run this SQL in your Supabase Dashboard > SQL Editor:**

```sql
-- STEP 1: Drop the restrictive constraint
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- STEP 2: Increase column length to handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(50);

-- STEP 3: Add updated constraint with all required operations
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

-- STEP 4: Add performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation 
ON public.webhook_queue(operation);

CREATE INDEX IF NOT EXISTS idx_webhook_queue_processed 
ON public.webhook_queue(processed) WHERE processed = false;
```

**Option 2: Apply the migration (if you have Supabase CLI working):**

```bash
# Push the existing migration
npx supabase db push
```

## Verification

After applying the fix, run this query to verify:

```sql
-- Check the constraint is properly applied
SELECT 
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

-- Check current webhook queue status
SELECT operation, COUNT(*) 
FROM public.webhook_queue 
GROUP BY operation;
```

## Why This Error Occurred

Your application code in `supabase/functions/process-email-automation/index.ts` uses these operations:
- `SEND_ACTIVATION_EMAIL`
- `SEND_PASSWORD_RESET` 
- `SEND_FORGOT_PASSWORD`

But your database constraint was only allowing:
- `INSERT`, `UPDATE`, `DELETE`, `SEND_EMAIL`

## Next Steps

1. **Apply the SQL fix above immediately**
2. **Test the email automation functionality**
3. **Monitor webhook processing logs**

The webhook error should disappear once you apply this fix.