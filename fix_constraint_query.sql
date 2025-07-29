-- Fix webhook_queue operation constraint to include all email operations
-- This migration fixes the error: "violates check constraint webhook_queue_operation_check"

-- First, drop the existing constraint
ALTER TABLE public.webhook_queue
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Ensure operation column can handle longer operation names
ALTER TABLE public.webhook_queue
ALTER COLUMN operation TYPE varchar(100);

-- Add updated constraint that includes all operations currently used in the system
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

-- Verify the constraint was applied successfully
SELECT
    conname as constraint_name,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conname = 'webhook_queue_operation_check';