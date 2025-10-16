-- Restore n8n webhook to process email queue
-- This webhook will be called by n8n to process queued emails

-- Create webhook function that n8n can call
CREATE OR REPLACE FUNCTION public.process_email_queue()
RETURNS JSONB AS $$
DECLARE
    webhook_record RECORD;
    result JSONB;
    processed_count INTEGER := 0;
BEGIN
    -- Get unprocessed email webhooks
    SELECT * INTO webhook_record
    FROM public.webhook_queue
    WHERE table_name = 'applications' 
    AND operation = 'SEND_EMAIL'
    AND processed = false
    AND attempts < max_attempts
    ORDER BY created_at ASC
    LIMIT 1;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', true,
            'message', 'No pending emails to process',
            'processed_count', 0
        );
    END IF;
    
    -- Mark as processed
    UPDATE public.webhook_queue
    SET 
        processed = true,
        processed_at = NOW(),
        attempts = attempts + 1
    WHERE id = webhook_record.id;
    
    -- Mark email as sent in applications table
    UPDATE public.applications
    SET 
        email_sent = true,
        auto_processed = true,
        updated_at = NOW()
    WHERE id = (webhook_record.payload->>'application_id')::UUID;
    
    processed_count := 1;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Email processed successfully',
        'processed_count', processed_count,
        'webhook_id', webhook_record.id,
        'application_id', webhook_record.payload->>'application_id',
        'template_code', webhook_record.payload->>'template_code',
        'candidate_email', webhook_record.payload->>'candidate_email'
    );
    
EXCEPTION WHEN OTHERS THEN
    -- Mark as failed
    UPDATE public.webhook_queue
    SET 
        attempts = attempts + 1,
        error_message = SQLERRM,
        processed_at = NOW()
    WHERE id = webhook_record.id;
    
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM,
        'webhook_id', webhook_record.id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.process_email_queue() TO authenticated;

-- Add comment
COMMENT ON FUNCTION public.process_email_queue() IS 
'Process email queue - called by n8n to send emails and mark them as sent'; 