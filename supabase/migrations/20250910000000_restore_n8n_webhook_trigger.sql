-- Restore N8N webhook trigger that was accidentally deleted in consolidate_config_tables migration
-- This ensures email automation through N8N continues to work

-- Re-create the n8n webhook function
CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
DECLARE
    payload JSONB;
    response_status INTEGER;
    response_body TEXT;
    webhook_headers TEXT[];
    webhook_url TEXT;
BEGIN
    -- Only process SEND_EMAIL operations
    IF NEW.operation = 'SEND_EMAIL' AND NEW.table_name = 'applications' THEN
        
        -- Get webhook URL from app_config
        SELECT value INTO webhook_url
        FROM app_config 
        WHERE key = 'webhook.n8n.hr_automation_url' AND is_active = true
        LIMIT 1;
        
        -- Use default URL if not configured
        IF webhook_url IS NULL THEN
            webhook_url := 'https://n8n.kienthanhtin.com/webhook/hr-automation';
        END IF;
        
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
                webhook_url,
                webhook_headers,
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
            
        EXCEPTION 
            WHEN OTHERS THEN
                RAISE WARNING 'N8n webhook call exception: %', SQLERRM;
        END;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Create trigger to call n8n when email is queued
DROP TRIGGER IF EXISTS trigger_call_n8n_webhook ON public.webhook_queue;
CREATE TRIGGER trigger_call_n8n_webhook
    AFTER INSERT ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.call_n8n_webhook();

-- Add webhook configuration to app_config
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES 
    ('webhook.n8n.hr_automation_url', 'https://n8n.kienthanhtin.com/webhook/hr-automation', 'N8N HR Automation webhook URL', 'webhook', 'string', false, false, true),
    ('email.method.active', 'N8N', 'Active email sending method (N8N or DIRECT)', 'email', 'string', false, false, true)
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- Add comments
COMMENT ON FUNCTION public.call_n8n_webhook() IS 
'Automatically calls n8n webhook when email is queued for processing - restored after consolidate_config_tables migration';

COMMENT ON TRIGGER trigger_call_n8n_webhook ON public.webhook_queue IS 
'Triggers n8n webhook call when new email is queued - essential for N8N email automation';

-- Verify trigger creation
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.triggers 
        WHERE trigger_name = 'trigger_call_n8n_webhook'
        AND event_object_table = 'webhook_queue'
    ) THEN
        RAISE NOTICE '✅ N8N webhook trigger created successfully';
    ELSE
        RAISE EXCEPTION '❌ Failed to create N8N webhook trigger';
    END IF;
END $$;