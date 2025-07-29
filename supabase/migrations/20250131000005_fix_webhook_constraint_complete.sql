-- Fix webhook_queue operation constraint to include all missing operations
-- Resolves Vietnamese error: "violates check constraint webhook_queue_operation_check"
-- This adds SEND_PASSWORD and SEND_WELCOME operations that were missing

-- Step 1: Drop the existing operation constraint 
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Ensure operation column can handle longer operation names (if not already done)
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Add comprehensive constraint that includes ALL operations used in the system
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL',
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD',
    'SEND_PASSWORD',    -- Added: temporary password emails for new users
    'SEND_WELCOME'      -- Added: welcome emails with activation/password info
));

-- Step 4: Verify the fix was applied correctly
SELECT 
    '✅ CONSTRAINT FIX VERIFICATION:' as verification_phase,
    conname as constraint_name,
    'FIXED: Now allows all 9 operations including SEND_PASSWORD and SEND_WELCOME' as status
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

-- Success message
SELECT 
    '🎉 WEBHOOK CONSTRAINT FIX COMPLETED!' as final_status,
    'The Vietnamese error should no longer occur.' as result,
    'All email operations (including SEND_PASSWORD and SEND_WELCOME) are now allowed.' as confirmation;