-- Fix webhook_queue operation constraint to include all email operations
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Add updated constraint that includes all operations currently used in the system
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL',
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD'
));