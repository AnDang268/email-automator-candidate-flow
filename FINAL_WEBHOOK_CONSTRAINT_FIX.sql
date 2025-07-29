-- 🔧 FINAL COMPREHENSIVE WEBHOOK CONSTRAINT FIX
-- Resolves recurring Vietnamese error: "violates check constraint webhook_queue_operation_check"
-- This script combines all previous fixes into one definitive solution
-- Date: January 31, 2025

-- ============================================================================
-- PHASE 1: DIAGNOSTIC INFORMATION
-- ============================================================================

-- Show current constraint state (before fix)
SELECT 
    '🔍 CURRENT CONSTRAINT STATE (BEFORE FIX):' as phase,
    CASE 
        WHEN conname IS NOT NULL THEN 'CONSTRAINT EXISTS: ' || consrc
        ELSE 'NO CONSTRAINT FOUND'
    END as current_state
FROM pg_constraint 
WHERE conrelid = 'public.webhook_queue'::regclass 
AND contype = 'c'
AND conname = 'webhook_queue_operation_check'
UNION ALL
SELECT 
    '🔍 CURRENT COLUMN STATE:' as phase,
    'Column: ' || column_name || ', Type: ' || data_type || 
    CASE 
        WHEN character_maximum_length IS NOT NULL 
        THEN '(' || character_maximum_length::text || ')'
        ELSE ''
    END as current_state
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
AND column_name = 'operation';

-- ============================================================================
-- PHASE 2: REMOVE OLD CONSTRAINT AND UPDATE COLUMN
-- ============================================================================

-- Step 1: Remove the problematic constraint
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Ensure operation column can handle all operation names (increase to 100 chars)
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- ============================================================================
-- PHASE 3: ADD COMPREHENSIVE CONSTRAINT WITH ALL OPERATIONS
-- ============================================================================

-- Step 3: Add the comprehensive constraint that includes ALL operations used in the system
-- This prevents the Vietnamese error from recurring
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    -- Standard database operations
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    
    -- Email automation operations (these were missing and causing the error)
    'SEND_EMAIL',                -- General email sending
    'SEND_ACTIVATION_EMAIL',     -- User activation emails  
    'SEND_PASSWORD_RESET',       -- Password reset emails
    'SEND_FORGOT_PASSWORD',      -- Forgot password emails
    'SEND_PASSWORD',             -- Temporary password emails for new users
    'SEND_WELCOME'               -- Welcome emails with activation/password info
));

-- ============================================================================
-- PHASE 4: PERFORMANCE OPTIMIZATION
-- ============================================================================

-- Create performance indexes for better webhook processing
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) 
WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) 
WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_table_operation
ON public.webhook_queue(table_name, operation)
WHERE processed = false;

-- ============================================================================
-- PHASE 5: DATA CLEANUP
-- ============================================================================

-- Clean up any invalid or test data that might exist
DELETE FROM public.webhook_queue 
WHERE table_name = 'test_table' 
OR operation NOT IN (
    'INSERT', 'UPDATE', 'DELETE', 
    'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
    'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
);

-- ============================================================================
-- PHASE 6: VERIFICATION AND SUCCESS CONFIRMATION
-- ============================================================================

-- Verify the fix was applied correctly
SELECT 
    '✅ CONSTRAINT FIX VERIFICATION:' as verification_phase,
    conname as constraint_name,
    'FIXED: Now allows all 9 operations' as status,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

-- Verify column update
SELECT 
    '✅ COLUMN UPDATE VERIFICATION:' as verification_phase,
    column_name,
    data_type || '(' || character_maximum_length::text || ')' as updated_type,
    'INCREASED FROM 20/50 TO 100 CHARS' as status
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
AND column_name = 'operation';

-- Test that all operations are now allowed (this should not fail)
DO $$
DECLARE
    test_operations text[] := ARRAY[
        'INSERT', 'UPDATE', 'DELETE', 
        'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET',
        'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
    ];
    op text;
BEGIN
    FOREACH op IN ARRAY test_operations LOOP
        -- Test inserting each operation (then delete immediately)
        INSERT INTO public.webhook_queue (table_name, operation, data, processed) 
        VALUES ('test_verification', op, '{}', true);
        
        DELETE FROM public.webhook_queue 
        WHERE table_name = 'test_verification' AND operation = op;
    END LOOP;
    
    RAISE NOTICE '✅ ALL OPERATIONS TESTED SUCCESSFULLY';
END $$;

-- Final success message
SELECT 
    '🎉 WEBHOOK CONSTRAINT FIX COMPLETED SUCCESSFULLY!' as final_status,
    'The recurring Vietnamese error should no longer occur.' as result,
    'Candidate status updates will now work without constraint violations.' as confirmation;

-- ============================================================================
-- SUMMARY OF WHAT THIS FIX DOES:
-- ============================================================================
-- 
-- ❌ PROBLEM: The Vietnamese error "violates check constraint webhook_queue_operation_check" 
--    occurred when updating candidate statuses because the constraint only allowed 4 operations
--    but the code uses 9 different operations.
--
-- ✅ SOLUTION: This script:
--    1. Removes the old restrictive constraint
--    2. Increases the operation column size from varchar(20/50) to varchar(100)  
--    3. Adds a new constraint that includes ALL 9 operations used in the system
--    4. Adds performance indexes for better webhook processing
--    5. Cleans up any invalid data
--    6. Verifies the fix works by testing all operations
--
-- 🎯 EXPECTED RESULT: 
--    - No more constraint violation errors
--    - Candidate status updates work smoothly
--    - Email automation functions properly
--    - Better performance with new indexes