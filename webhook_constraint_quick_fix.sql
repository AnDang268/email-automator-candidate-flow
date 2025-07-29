-- Quick fix for webhook_queue constraint issue
-- Resolves: "violates check constraint webhook_queue_operation_check"

-- Drop existing constraint
ALTER TABLE public.webhook_queue DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Ensure column can handle longer operation names
ALTER TABLE public.webhook_queue ALTER COLUMN operation TYPE varchar(50);

-- Add comprehensive constraint with all operations currently used
ALTER TABLE public.webhook_queue ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 'UPDATE', 'DELETE',
    'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
    'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME'
));

-- Add performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) WHERE processed = false;