-- COMPLETE FIX for webhook_queue operation constraint 
-- This fixes the error: "violates check constraint webhook_queue_operation_check"
-- Updated: January 31, 2025 - Includes ALL operations to prevent future issues

-- Step 1: Drop the existing constraint
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Ensure operation column can handle longer operation names  
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Add comprehensive constraint with ALL operations used in the system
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
    
    -- User management operations (THESE WERE MISSING!)
    'SEND_PASSWORD',
    'SEND_WELCOME'
));

-- Step 4: Add performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) WHERE processed = false;

-- Step 5: Verify the constraint was applied successfully
SELECT 
    conname as constraint_name,
    consrc as constraint_definition
FROM pg_constraint 
WHERE conname = 'webhook_queue_operation_check';