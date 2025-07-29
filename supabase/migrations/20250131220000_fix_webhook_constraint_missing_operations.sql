-- Fix webhook constraint missing operations
-- Resolves: "violates check constraint webhook_queue_operation_check"
-- Missing operations: SEND_PASSWORD, SEND_WELCOME
-- Date: January 31, 2025

-- Step 1: Drop the existing constraint to recreate with all operations
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Ensure operation column can handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Add comprehensive constraint with ALL operations (including missing ones)
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    -- Standard database operations
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    
    -- Email automation operations (complete list)
    'SEND_EMAIL',                -- General email sending
    'SEND_ACTIVATION_EMAIL',     -- User activation emails  
    'SEND_PASSWORD_RESET',       -- Password reset emails
    'SEND_FORGOT_PASSWORD',      -- Forgot password emails
    'SEND_PASSWORD',             -- Temporary password emails for new users (was missing!)
    'SEND_WELCOME'               -- Welcome emails with activation/password info (was missing!)
));

-- Step 4: Performance indexes (if not exist)
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed 
ON public.webhook_queue(operation, processed) 
WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) 
WHERE processed = false;

-- Step 5: Verification
DO $$
DECLARE
    constraint_count integer;
    test_operations text[] := ARRAY[
        'INSERT', 'UPDATE', 'DELETE', 
        'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET',
        'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
    ];
    op text;
BEGIN
    -- Check constraint exists
    SELECT COUNT(*) INTO constraint_count 
    FROM pg_constraint 
    WHERE conname = 'webhook_queue_operation_check';
    
    IF constraint_count = 0 THEN
        RAISE EXCEPTION 'FAILED: webhook_queue_operation_check constraint was not created';
    END IF;
    
    -- Test each operation can be inserted
    FOREACH op IN ARRAY test_operations LOOP
        BEGIN
            INSERT INTO public.webhook_queue (table_name, operation, data, processed) 
            VALUES ('test_constraint_' || op, op, '{}', true);
            
            DELETE FROM public.webhook_queue 
            WHERE table_name = 'test_constraint_' || op AND operation = op;
            
            RAISE NOTICE 'Operation % tested successfully', op;
        EXCEPTION WHEN check_violation THEN
            RAISE EXCEPTION 'FAILED: Operation % violates constraint', op;
        END;
    END LOOP;
    
    RAISE NOTICE 'SUCCESS: All 9 operations are now allowed in webhook_queue constraint';
END $$;

-- Final verification query
SELECT 
    'webhook_queue_operation_check' as constraint_name,
    'FIXED - Now allows all 9 operations including SEND_PASSWORD and SEND_WELCOME' as status,
    CASE 
        WHEN consrc LIKE '%SEND_PASSWORD%' AND consrc LIKE '%SEND_WELCOME%' 
        THEN 'COMPLETE - Missing operations added'
        ELSE 'ERROR - Still missing operations'
    END as verification
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';