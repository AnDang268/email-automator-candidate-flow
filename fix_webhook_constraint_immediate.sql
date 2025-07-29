-- IMMEDIATE FIX FOR WEBHOOK CONSTRAINT ISSUE
-- Fixes Vietnamese error: "violates check constraint webhook_queue_operation_check"
-- Apply this directly to your database if migrations are not working
-- Date: January 31, 2025

-- ============================================================================
-- PROBLEM ANALYSIS
-- ============================================================================
-- Current constraint only allows 7 operations:
-- 'INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 
-- 'SEND_PASSWORD_RESET', 'SEND_FORGOT_PASSWORD'
--
-- But the system uses 9 operations (missing 2):
-- + 'SEND_PASSWORD' (for new user temporary passwords)
-- + 'SEND_WELCOME' (for welcome emails with activation info)

-- ============================================================================
-- IMMEDIATE FIX
-- ============================================================================

-- Step 1: Remove the restrictive constraint
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Increase column size to handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Create new constraint with ALL 9 operations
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
    'SEND_PASSWORD',     -- This was missing!
    'SEND_WELCOME'       -- This was missing!
));

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Test that all operations are now allowed
INSERT INTO public.webhook_queue (table_name, operation, data, processed) VALUES
('test_fix', 'SEND_PASSWORD', '{"test": "fix"}', true),
('test_fix', 'SEND_WELCOME', '{"test": "fix"}', true);

-- Clean up test data
DELETE FROM public.webhook_queue WHERE table_name = 'test_fix';

-- Show final constraint state
SELECT 
    'webhook_queue_operation_check' as constraint_name,
    CASE 
        WHEN consrc LIKE '%SEND_PASSWORD%' AND consrc LIKE '%SEND_WELCOME%' 
        THEN '✅ FIXED - All 9 operations now allowed'
        ELSE '❌ ERROR - Still missing operations'
    END as status,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

-- Success message
SELECT '🎉 WEBHOOK CONSTRAINT FIX COMPLETED! The Vietnamese error should be resolved.' as result;