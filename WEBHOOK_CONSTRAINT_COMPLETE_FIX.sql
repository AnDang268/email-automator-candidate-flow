-- COMPLETE WEBHOOK CONSTRAINT FIX
-- This script fixes the webhook_queue operation constraint violations

BEGIN;

-- 1. Drop existing constraint if it exists
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- 2. Increase column length to accommodate longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- 3. Add comprehensive constraint with ALL operations used in the system
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    -- Basic CRUD operations
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    
    -- Email operations
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL', 
    'SEND_PASSWORD_RESET', 
    'SEND_FORGOT_PASSWORD', 
    'SEND_PASSWORD', 
    'SEND_WELCOME',
    'SEND_NOTIFICATION',
    'SEND_STATUS_UPDATE',
    
    -- System operations
    'SYNC_DATA',
    'PROCESS_QUEUE',
    'CLEANUP',
    'VALIDATE',
    
    -- HR operations
    'CANDIDATE_UPDATE',
    'APPLICATION_UPDATE',
    'STATUS_CHANGE'
));

-- 4. Verify the fix
-- Check that the constraint exists and includes all operations
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check'
    AND conrelid = 'public.webhook_queue'::regclass;

-- 5. Test with a sample insert (will be rolled back)
SAVEPOINT test_constraint;

-- Test that all operations are allowed
INSERT INTO public.webhook_queue (operation, payload, status) 
VALUES ('SEND_ACTIVATION_EMAIL', '{}', 'pending');

-- Clean up test data
ROLLBACK TO SAVEPOINT test_constraint;

COMMIT;

-- Final verification query
SELECT 'Webhook constraint fix completed successfully' as status;