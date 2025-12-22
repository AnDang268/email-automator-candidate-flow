-- Generic N8N Webhook Trigger & Configuration
-- This migration:
-- 1. Seeds app_config with N8N settings (URL, Secret)
-- 2. Makes call_n8n_webhook generic (any table, any operation)
-- 3. Fetches the webhook URL dynamically from app_config

-- 1. Seed app_config (if not exists)
INSERT INTO public.app_config (key, value, category, description, data_type, is_active, is_public, is_encrypted)
VALUES 
    ('n8n.webhook.url', 'https://auto.kienthanhtin.com/webhook/hr-automation', 'webhook', 'URL của N8N Webhook chính. Tất cả sự kiện trong webhook_queue sẽ được gửi đến đây.', 'string', true, false, false),
    ('n8n.webhook.secret', 'change_me_to_random_secret', 'webhook', 'Secret key để xác thực request từ N8N (Inbound Security)', 'string', true, false, true)
ON CONFLICT (key) DO NOTHING;

-- 2. Create generic N8N webhook function
CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
DECLARE
    payload JSONB;
    response_status INTEGER;
    response_body TEXT;
    webhook_headers TEXT[];
    webhook_url TEXT;
    config_record RECORD;
BEGIN
    -- FETCH SETTINGS FROM app_config
    -- Use simple query for now. In high load, we might need a caching strategy, 
    -- but for webhook queue (async), a simple select is fine.
    SELECT value INTO webhook_url 
    FROM public.app_config 
    WHERE key = 'n8n.webhook.url' AND is_active = true 
    LIMIT 1;

    -- If no URL configured, log warning and exit (don't fail transaction)
    IF webhook_url IS NULL OR webhook_url = '' THEN
        RAISE WARNING 'N8N Webhook URL not configured in app_config (key: n8n.webhook.url)';
        RETURN NEW;
    END IF;

    -- Prepare Generic Payload
    -- We send the FULL payload from the queue, plus metadata
    payload := jsonb_build_object(
        'webhook_id', NEW.id,
        'operation', NEW.operation,
        'table_name', NEW.table_name,
        'payload', NEW.payload,
        'created_at', NEW.created_at,
        'webhook_type', 'database_trigger',
        'timestamp', now()
    );
    
    -- Prepare headers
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
    EXCEPTION WHEN OTHERS THEN
        -- Log error but don't fail the transaction
        RAISE WARNING 'N8n webhook call failed with exception: %', SQLERRM;
        response_status := 500;
        response_body := 'Exception: ' || SQLERRM;
    END;
    
    -- Log the webhook call
    RAISE NOTICE 'Called n8n webhook: url=%, id=%, status=%', webhook_url, NEW.id, response_status;
        
    -- If webhook call failed, log warning but don't fail the transaction
    IF response_status IS NULL OR response_status < 200 OR response_status >= 300 THEN
        RAISE WARNING 'N8n webhook call failed: status=%, response=%', response_status, response_body;
    END IF;

    -- Update processed status if successful (optional, usually we rely on another worker or N8N callback to mark as processed, 
    -- but for fire-and-forget, we can mark it here if we trust the http call)
    -- For now, we leave 'processed' as false, so a separate cleanup job or N8N callback can mark it.
    -- Or if you want "at least once" delivery logic, you can keep logic as is.
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 3. Re-ensure the trigger exists (it should already be there from previous migration, but good to be safe)
DROP TRIGGER IF EXISTS trigger_call_n8n_webhook ON public.webhook_queue;
CREATE TRIGGER trigger_call_n8n_webhook
    AFTER INSERT ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.call_n8n_webhook();

-- Log migration
INSERT INTO public.webhook_queue (table_name, operation, payload, processed)
VALUES ('system', 'MIGRATION_LOG', '{"migration": "generic_n8n_webhook_v1"}', true);
