-- Comprehensive fix for webhook_queue constraint issue
-- This resolves the Vietnamese error: "violates check constraint webhook_queue_operation_check"
-- Date: 2025-01-31

BEGIN;

-- Step 1: Check current constraint
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'webhook_queue_operation_check'
    ) THEN
        RAISE NOTICE 'Found existing webhook_queue_operation_check constraint, dropping it...';
        ALTER TABLE public.webhook_queue 
        DROP CONSTRAINT webhook_queue_operation_check;
    ELSE
        RAISE NOTICE 'No existing webhook_queue_operation_check constraint found';
    END IF;
END $$;

-- Step 2: Ensure operation column can handle all operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(50);

-- Step 3: Add comprehensive constraint that includes ALL operations used in the system
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    -- Basic CRUD operations
    'INSERT', 
    'UPDATE', 
    'DELETE',
    -- Email operations (currently used)
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL',
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD',
    'SEND_PASSWORD',
    'SEND_WELCOME'
));

-- Step 4: Add performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) WHERE processed = false;

-- Step 5: Verification
DO $$
DECLARE
    constraint_def text;
BEGIN
    SELECT consrc INTO constraint_def
    FROM pg_constraint 
    WHERE conname = 'webhook_queue_operation_check';
    
    IF constraint_def IS NOT NULL THEN
        RAISE NOTICE 'SUCCESS: webhook_queue_operation_check constraint created successfully';
        RAISE NOTICE 'Constraint definition: %', constraint_def;
    ELSE
        RAISE EXCEPTION 'FAILED: webhook_queue_operation_check constraint was not created';
    END IF;
END $$;

-- Step 6: Test the constraint with all allowed operations
DO $$
DECLARE
    test_operations text[] := ARRAY[
        'INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL',
        'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET',
        'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
    ];
    op text;
BEGIN
    RAISE NOTICE 'Testing all allowed operations...';
    
    FOREACH op IN ARRAY test_operations LOOP
        -- Test insert (will be rolled back)
        BEGIN
            INSERT INTO public.webhook_queue (table_name, operation, payload, created_at, processed)
            VALUES ('test_table', op, '{}', NOW(), false);
            
            -- Clean up test data immediately
            DELETE FROM public.webhook_queue 
            WHERE table_name = 'test_table' AND operation = op;
            
            RAISE NOTICE '✅ Operation % is allowed', op;
        EXCEPTION WHEN check_violation THEN
            RAISE EXCEPTION '❌ Operation % failed constraint check', op;
        END;
    END LOOP;
    
    RAISE NOTICE '🎉 All operations tested successfully!';
END $$;

COMMIT;

-- Final status report
SELECT 
    'WEBHOOK_CONSTRAINT_FIX' as component,
    'COMPLETED' as status,
    'All SEND_ operations now allowed in webhook_queue' as message,
    NOW() as fixed_at;