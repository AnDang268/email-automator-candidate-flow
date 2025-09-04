-- Fix Empty Array Type Casting Issues
-- This migration addresses the "cannot determine type of empty array" error
-- by ensuring all empty arrays are properly typed

-- 1. Fix the call_n8n_webhook function with proper type casting
DROP FUNCTION IF EXISTS public.call_n8n_webhook() CASCADE;

CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
DECLARE
    payload JSONB;
    response_status INTEGER;
    response_body TEXT;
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
        
        -- Call n8n webhook with explicit type casting for empty array
        SELECT status, content INTO response_status, response_body
        FROM http((
            'POST',
            'https://n8n.kienthanhtin.com/webhook/hr-automation',
            ARRAY[]::http_header[],
            'application/json',
            payload::text
        ));
        
        -- Log the webhook call
        RAISE NOTICE 'Called n8n webhook for email queue: webhook_id=%, status=%, response=%', 
            NEW.id, response_status, response_body;
            
        -- If webhook call failed, log error but don't fail the transaction
        IF response_status < 200 OR response_status >= 300 THEN
            RAISE WARNING 'N8n webhook call failed: status=%, response=%', response_status, response_body;
        END IF;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 2. Recreate the trigger
CREATE TRIGGER trigger_call_n8n_webhook
    AFTER INSERT ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.call_n8n_webhook();

-- 3. Ensure applications table has proper default values for JSONB fields
-- This prevents empty array issues when inserting/updating applications
ALTER TABLE public.applications 
ALTER COLUMN email_status_sent SET DEFAULT '{}'::jsonb;

-- Update any existing NULL values to empty JSONB object
UPDATE public.applications 
SET email_status_sent = '{}'::jsonb 
WHERE email_status_sent IS NULL;

-- 4. Create a function to safely handle JSONB operations
CREATE OR REPLACE FUNCTION safe_jsonb_merge(
    target JSONB,
    source JSONB
) RETURNS JSONB AS $$
BEGIN
    -- Ensure both are not null and merge safely
    RETURN COALESCE(target, '{}'::jsonb) || COALESCE(source, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 5. Update the mark_email_sent_for_status function to use safe JSONB operations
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

-- 6. Add proper comments
COMMENT ON FUNCTION public.call_n8n_webhook() IS 
'Calls n8n webhook when email is queued (fixed empty array type casting)';

COMMENT ON FUNCTION public.safe_jsonb_merge(JSONB, JSONB) IS 
'Safely merges two JSONB objects, handling null values';

COMMENT ON FUNCTION public.mark_email_sent_for_status(UUID, TEXT) IS 
'Marks email as sent for specific status using safe JSONB operations';

-- 7. Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.safe_jsonb_merge(JSONB, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_email_sent_for_status(UUID, TEXT) TO authenticated;

-- 8. Log the migration completion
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
        'migration', 'fix_empty_array_type_casting',
        'version', '20250131250000',
        'description', 'Fixed empty array type casting issues',
        'fixes', jsonb_build_array(
            'Proper http_header[] type casting',
            'Safe JSONB operations',
            'Default values for JSONB fields'
        )
    ),
    NOW(),
    true
); 