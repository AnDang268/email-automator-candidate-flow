-- Complete fix for webhook_queue operation constraint
-- Includes ALL operations used in the system to prevent constraint violations
-- This fixes the error when changing application status from interview to accept

-- Step 1: Drop any existing operation constraint 
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Ensure operation column can handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Add comprehensive constraint that includes ALL operations used in the system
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
    
    -- User management operations (MISSING FROM PREVIOUS MIGRATIONS)
    'SEND_PASSWORD',
    'SEND_WELCOME'
));

-- Step 4: Create performance indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) WHERE processed = false;

-- Step 5: Verification
SELECT 
    'webhook_queue_operation_check' as constraint_name,
    string_agg(
        unnest(string_to_array(
            replace(replace(consrc, 'CHECK ((operation)::text = ANY ((ARRAY[', ''), '])::text[]))', ''), 
            ',')), ', '
    ) as allowed_operations
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';