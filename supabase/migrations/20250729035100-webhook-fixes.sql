-- Comprehensive fix for webhook_queue issues
-- Fixes both operation constraint and column length issues
-- Includes ALL operations used in the system: SEND_PASSWORD and SEND_WELCOME

-- Step 1: Drop the existing operation constraint 
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Increase the operation column length to accommodate longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Add updated constraint that includes all operations currently used in the system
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

-- Step 4: Add index on operation column for better performance
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation 
ON public.webhook_queue(operation);

-- Step 5: Add index on processed column for better performance of unprocessed queries
CREATE INDEX IF NOT EXISTS idx_webhook_queue_processed 
ON public.webhook_queue(processed) WHERE processed = false;

-- Step 6: Add composite index for better performance on unprocessed operations
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed 
ON public.webhook_queue(operation, processed) WHERE processed = false;

-- Verification query
SELECT 
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';