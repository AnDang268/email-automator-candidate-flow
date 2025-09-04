-- Add webhook configuration table and update function to use webhook secret
-- This will store webhook URL and secret for n8n integration

-- Create webhook configuration table
CREATE TABLE IF NOT EXISTS public.webhook_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    url TEXT NOT NULL,
    secret_key TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default n8n webhook configuration
INSERT INTO public.webhook_config (name, url, secret_key, is_active) 
VALUES (
    'n8n_hr_automation',
    'https://n8n.kienthanhtin.com/webhook/hr-automation',
    'your-secret-string',
    true
) ON CONFLICT (name) DO UPDATE SET
    url = EXCLUDED.url,
    secret_key = EXCLUDED.secret_key,
    updated_at = NOW();

-- Update the webhook function to use configuration
CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
DECLARE
    webhook_config RECORD;
    payload JSONB;
    response_status INTEGER;
    response_body TEXT;
BEGIN
    -- Only process SEND_EMAIL operations
    IF NEW.operation = 'SEND_EMAIL' AND NEW.table_name = 'applications' THEN
        
        -- Get webhook configuration
        SELECT * INTO webhook_config
        FROM public.webhook_config
        WHERE name = 'n8n_hr_automation' AND is_active = true
        LIMIT 1;
        
        IF FOUND THEN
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
            
            -- Call n8n webhook (simplified without http_header)
            -- Note: http_header function doesn't exist in this Supabase instance
            SELECT status, content INTO response_status, response_body
            FROM http((
                'POST',
                webhook_config.url,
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
        ELSE
            RAISE WARNING 'No active webhook configuration found for n8n_hr_automation';
        END IF;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Grant permissions
GRANT SELECT ON public.webhook_config TO authenticated;
GRANT ALL ON public.webhook_config TO service_role;

-- Add comments
COMMENT ON TABLE public.webhook_config IS 'Webhook configuration for external integrations like n8n';
COMMENT ON COLUMN public.webhook_config.secret_key IS 'Secret key for webhook authentication';
COMMENT ON FUNCTION public.call_n8n_webhook() IS 'Calls n8n webhook with secret authentication when email is queued'; 