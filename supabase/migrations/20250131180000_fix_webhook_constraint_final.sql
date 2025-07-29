-- Comprehensive fix for webhook_queue constraint issue
-- This resolves the Vietnamese error: "violates check constraint webhook_queue_operation_check"
-- Date: 2025-01-31

-- Step 1: Drop existing constraint if it exists
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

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
    -- Email operations (currently used in system)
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