-- Comprehensive webhook_queue constraint fix for all operations
-- This migration fixes constraint violations by including ALL operations used in the system
-- Date: January 31, 2025

-- Step 1: Drop any existing operation constraint 
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Ensure operation column can handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Add comprehensive constraint that includes ALL operations found in the codebase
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

-- Step 4: Create performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) WHERE processed = false;

-- Step 5: Add cleanup function for old webhook entries
CREATE OR REPLACE FUNCTION public.cleanup_old_webhook_entries(
    days_old INTEGER DEFAULT 30
)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.webhook_queue 
    WHERE processed = true 
    AND created_at < NOW() - INTERVAL '1 day' * days_old;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RAISE NOTICE 'Cleaned up % old webhook entries', deleted_count;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Verification: Check current constraints and test all operations
DO $$
DECLARE
    test_operations TEXT[] := ARRAY[
        'INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL',
        'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
        'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
    ];
    op TEXT;
BEGIN
    RAISE NOTICE 'Testing webhook_queue constraint with all operations...';
    
    FOR op IN SELECT unnest(test_operations)
    LOOP
        -- Test constraint by attempting to insert (then rollback)
        BEGIN
            INSERT INTO public.webhook_queue (table_name, operation, payload, created_at, processed)
            VALUES ('test_table', op, '{}', NOW(), false);
            
            -- If we get here, the operation is allowed
            RAISE NOTICE 'Operation % - PASSED', op;
            
            -- Rollback the test insert
            ROLLBACK TO SAVEPOINT test_op;
        EXCEPTION WHEN check_violation THEN
            RAISE NOTICE 'Operation % - FAILED (constraint violation)', op;
            ROLLBACK TO SAVEPOINT test_op;
        END;
        
        SAVEPOINT test_op;
    END LOOP;
    
    RAISE NOTICE 'Constraint testing completed';
END;
$$;

-- Final verification query
SELECT 
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';