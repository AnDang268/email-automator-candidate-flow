-- FINAL WEBHOOK CONSTRAINT FIX FOR SUPABASE
-- Run this script in your Supabase SQL Editor to fix the constraint violation
-- Date: January 31, 2025

-- Step 1: Safety check - show current constraint state
SELECT 'BEFORE FIX - Current webhook_queue constraints:' as message;
SELECT 
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'public.webhook_queue'::regclass 
AND contype = 'c';

-- Step 2: Show current column definition
SELECT 'BEFORE FIX - Current operation column definition:' as message;
SELECT 
    column_name,
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
AND column_name = 'operation';

-- Step 3: Drop existing constraint if it exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'webhook_queue_operation_check'
    ) THEN
        ALTER TABLE public.webhook_queue 
        DROP CONSTRAINT webhook_queue_operation_check;
        RAISE NOTICE 'Dropped existing webhook_queue_operation_check constraint';
    ELSE
        RAISE NOTICE 'No existing webhook_queue_operation_check constraint found';
    END IF;
END $$;

-- Step 4: Ensure operation column can handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

RAISE NOTICE 'Updated operation column to VARCHAR(100)';

-- Step 5: Add comprehensive constraint with ALL operations used in the system
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    -- Standard database operations
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    
    -- Email automation operations
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL', 
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD',
    
    -- User management operations
    'SEND_PASSWORD',
    'SEND_WELCOME'
));

RAISE NOTICE 'Added comprehensive webhook_queue_operation_check constraint';

-- Step 6: Test all operations to ensure they work
DO $$
DECLARE
    test_operations TEXT[] := ARRAY[
        'INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL',
        'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
        'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
    ];
    op TEXT;
    test_passed INTEGER := 0;
    test_failed INTEGER := 0;
BEGIN
    RAISE NOTICE '=== TESTING ALL WEBHOOK OPERATIONS ===';
    
    FOR op IN SELECT unnest(test_operations)
    LOOP
        BEGIN
            -- Create a savepoint for each test
            EXECUTE 'SAVEPOINT test_' || replace(op, '_', '') || '_op';
            
            -- Test constraint by attempting to insert
            INSERT INTO public.webhook_queue (table_name, operation, payload, created_at, processed)
            VALUES ('test_table', op, '{"test": true}', NOW(), false);
            
            -- If we get here, the operation is allowed
            RAISE NOTICE 'Operation % - ✅ PASSED', op;
            test_passed := test_passed + 1;
            
            -- Rollback the test insert
            EXECUTE 'ROLLBACK TO SAVEPOINT test_' || replace(op, '_', '') || '_op';
            
        EXCEPTION 
            WHEN check_violation THEN
                RAISE NOTICE 'Operation % - ❌ FAILED (constraint violation)', op;
                test_failed := test_failed + 1;
                EXECUTE 'ROLLBACK TO SAVEPOINT test_' || replace(op, '_', '') || '_op';
            WHEN OTHERS THEN
                RAISE NOTICE 'Operation % - ❌ FAILED (error: %)', op, SQLERRM;
                test_failed := test_failed + 1;
                EXECUTE 'ROLLBACK TO SAVEPOINT test_' || replace(op, '_', '') || '_op';
        END;
    END LOOP;
    
    RAISE NOTICE '=== TEST RESULTS ===';
    RAISE NOTICE 'Passed: % operations', test_passed;
    RAISE NOTICE 'Failed: % operations', test_failed;
    
    IF test_failed = 0 THEN
        RAISE NOTICE '🎉 ALL TESTS PASSED! Webhook constraint is working correctly.';
    ELSE
        RAISE NOTICE '⚠️  Some tests failed. Please review the constraint definition.';
    END IF;
END $$;

-- Step 7: Final verification - show updated constraint
SELECT '=== AFTER FIX - Updated constraint ===';
SELECT 
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';

-- Step 8: Show updated column definition
SELECT '=== AFTER FIX - Updated column definition ===';
SELECT 
    column_name,
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
AND column_name = 'operation';

-- Step 9: Create performance indexes for better webhook processing
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) 
WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) 
WHERE processed = false;

RAISE NOTICE '✅ Webhook constraint fix completed successfully!';
RAISE NOTICE 'You can now use all email operations without constraint violations.';