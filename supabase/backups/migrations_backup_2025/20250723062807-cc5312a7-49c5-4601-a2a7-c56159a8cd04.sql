-- Fix webhook_queue operation constraint to allow SEND_EMAIL operation
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Add new constraint that allows INSERT, UPDATE, DELETE, and SEND_EMAIL operations
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL'));