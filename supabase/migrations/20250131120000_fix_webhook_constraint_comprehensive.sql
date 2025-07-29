-- Fix webhook_queue constraint to include ALL operations used in the system
-- This migration resolves the constraint violation error when updating application statuses
-- Date: 2025-01-31 12:00:00

-- Drop existing constraint that is too restrictive
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Ensure operation column can handle all operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Add comprehensive constraint with ALL operations used in the system
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    -- Standard database operations
    'INSERT', 'UPDATE', 'DELETE', 
    
    -- Email automation operations (these were missing and causing errors)
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL',
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD',
    'SEND_PASSWORD',
    'SEND_WELCOME'
));

-- Create performance indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) 
WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) 
WHERE processed = false;