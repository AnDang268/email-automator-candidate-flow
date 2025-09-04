-- Complete fix for webhook_queue operation constraint and type casting issues
-- This migration addresses:
-- 1. Webhook constraint violations 
-- 2. HTTP header type casting errors
-- 3. Empty array type casting issues
-- 4. Performance optimization with indexes

-- Drop existing problematic function and trigger first
DROP TRIGGER IF EXISTS trigger_call_n8n_webhook ON public.webhook_queue;
DROP FUNCTION IF EXISTS public.call_n8n_webhook() CASCADE;

-- Fix webhook_queue table constraints and column types
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Ensure operation column can handle longer operation names
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Add comprehensive constraint that includes ALL operations used in the system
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
    'SEND_WELCOME',
    
    -- System operations
    'MIGRATION_LOG'
));

-- Fix applications table JSONB defaults
ALTER TABLE public.applications 
ALTER COLUMN email_status_sent SET DEFAULT '{}'::jsonb;

-- Update any existing NULL values to empty JSONB object
UPDATE public.applications 
SET email_status_sent = '{}'::jsonb 
WHERE email_status_sent IS NULL;

-- Create safe JSONB merge function
CREATE OR REPLACE FUNCTION safe_jsonb_merge(
    target JSONB,
    source JSONB
) RETURNS JSONB AS $$
BEGIN
    RETURN COALESCE(target, '{}'::jsonb) || COALESCE(source, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Create improved n8n webhook function with proper type casting
CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
DECLARE
    payload JSONB;
    response_status INTEGER;
    response_body TEXT;
    webhook_headers TEXT[];
BEGIN
    -- Only process SEND_EMAIL operations
    IF NEW.operation = 'SEND_EMAIL' AND NEW.table_name = 'applications' THEN
        
        -- Prepare payload for n8n
        payload := jsonb_build_object(
            'webhook_id', NEW.id,
            'application_id', NEW.payload->>'application_id',
            'candidate_email', NEW.payload->>'candidate_email',
            'template_code', NEW.payload->>'template_code',
            'new_status', NEW.payload->>'new_status',
            'old_status', NEW.payload->>'old_status',
            'candidate_name', NEW.payload->>'candidate_name',
            'position', NEW.payload->>'position',
            'department', NEW.payload->>'department',
            'webhook_type', 'email_queue_notification',
            'timestamp', now()
        );
        
        -- Prepare headers array properly
        webhook_headers := ARRAY['Content-Type: application/json'];
        
        -- Call n8n webhook with safe error handling
        BEGIN
            SELECT status, content INTO response_status, response_body
            FROM http((
                'POST',
                'https://n8n.kienthanhtin.com/webhook/hr-automation',
                webhook_headers,
                'application/json',
                payload::text
            ));
        EXCEPTION WHEN OTHERS THEN
            -- Log error but don't fail the transaction
            RAISE WARNING 'N8n webhook call failed with exception: %', SQLERRM;
            response_status := 500;
            response_body := 'Exception: ' || SQLERRM;
        END;
        
        -- Log the webhook call
        RAISE NOTICE 'Called n8n webhook for email queue: webhook_id=%, status=%, response=%', 
            NEW.id, response_status, response_body;
            
        -- If webhook call failed, log warning but don't fail the transaction
        IF response_status IS NULL OR response_status < 200 OR response_status >= 300 THEN
            RAISE WARNING 'N8n webhook call failed: status=%, response=%', response_status, response_body;
        END IF;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Recreate the trigger
CREATE TRIGGER trigger_call_n8n_webhook
    AFTER INSERT ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.call_n8n_webhook();

-- Create performance indexes for webhook operations
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation 
ON public.webhook_queue(operation);

-- Update mark_email_sent_for_status function to use safe JSONB operations
CREATE OR REPLACE FUNCTION mark_email_sent_for_status(
    app_id UUID,
    status_code TEXT
) RETURNS VOID AS $$
BEGIN
    UPDATE public.applications
    SET email_status_sent = safe_jsonb_merge(
        email_status_sent, 
        jsonb_build_object(status_code, true)
    )
    WHERE id = app_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.safe_jsonb_merge(JSONB, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_email_sent_for_status(UUID, TEXT) TO authenticated;

-- Add helpful comments
COMMENT ON FUNCTION public.call_n8n_webhook() IS 
'Calls n8n webhook when email is queued (fixed all type casting issues)';

COMMENT ON FUNCTION public.safe_jsonb_merge(JSONB, JSONB) IS 
'Safely merges two JSONB objects, handling null values';

COMMENT ON FUNCTION public.mark_email_sent_for_status(UUID, TEXT) IS 
'Marks email as sent for specific status using safe JSONB operations';

-- Log the migration completion
INSERT INTO public.webhook_queue (
    table_name, 
    operation, 
    payload, 
    created_at, 
    processed
) VALUES (
    'system',
    'MIGRATION_LOG',
    jsonb_build_object(
        'migration', 'complete_webhook_operations_fix',
        'version', '20250201000000',
        'description', 'Fixed all webhook, type casting, and performance issues',
        'fixes', jsonb_build_array(
            'Comprehensive webhook constraint fix',
            'Safe HTTP header handling',
            'Proper type casting for arrays',
            'JSONB safe operations',
            'Performance indexes',
            'Error handling improvements'
        )
    ),
    NOW(),
    true
); 