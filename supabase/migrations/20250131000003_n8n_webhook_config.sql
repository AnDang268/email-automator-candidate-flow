-- N8N Webhook Configuration and Function Updates
-- Updates user email functions to use existing template codes
-- Configures webhook system for n8n integration

-- Update user activation function to use existing template codes
CREATE OR REPLACE FUNCTION public.trigger_user_activation_email(
    user_email TEXT, 
    user_name TEXT,
    activation_token TEXT DEFAULT NULL,
    redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth',
    template_code TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
    final_template_code TEXT;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email;
    
    IF NOT FOUND THEN
        RAISE NOTICE 'User profile not found for activation email: %', user_email;
    END IF;
    
    -- Use provided template_code or default
    final_template_code := COALESCE(template_code, 'TEMPLATE_USER_ACTIVATION');
    
    -- Insert webhook queue entry to trigger activation email
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        'auth_users',
        'SEND_ACTIVATION_EMAIL',
        jsonb_build_object(
            'email', user_email,
            'full_name', COALESCE(user_name, user_profile.full_name, 'User'),
            'activation_token', COALESCE(activation_token, ''),
            'redirect_url', redirect_url,
            'template_code', final_template_code,
            'webhook_type', 'sendmail',
            'n8n_webhook_trigger', true
        ),
        NOW(),
        false
    );
    
    RETURN TRUE;
EXCEPTION WHEN others THEN
    RAISE WARNING 'Failed to queue activation email for %: %', user_email, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Update user password function to use existing template codes
CREATE OR REPLACE FUNCTION public.trigger_user_password_email(
    user_email TEXT,
    user_name TEXT,
    temp_password TEXT,
    redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth',
    template_code TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
    final_template_code TEXT;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email;
    
    IF NOT FOUND THEN
        RAISE NOTICE 'User profile not found for password email: %', user_email;
    END IF;
    
    -- Use provided template_code or default
    final_template_code := COALESCE(template_code, 'TEMPLATE_TEMP_PASSWORD');
    
    -- Insert webhook queue entry to trigger password email
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        'auth_users',
        'SEND_PASSWORD',
        jsonb_build_object(
            'email', user_email,
            'full_name', COALESCE(user_name, user_profile.full_name, 'User'),
            'temp_password', temp_password,
            'redirect_url', redirect_url,
            'template_code', final_template_code,
            'webhook_type', 'sendmail',
            'n8n_webhook_trigger', true
        ),
        NOW(),
        false
    );
    
    RETURN TRUE;
EXCEPTION WHEN others THEN
    RAISE WARNING 'Failed to queue password email for %: %', user_email, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Update welcome email function to use existing template codes
CREATE OR REPLACE FUNCTION public.trigger_user_welcome_email(
    user_email TEXT,
    user_name TEXT,
    temp_password TEXT DEFAULT NULL,
    activation_token TEXT DEFAULT NULL,
    redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth',
    template_code TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
    final_template_code TEXT;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email;
    
    -- Use provided template_code or determine default based on available data
    IF template_code IS NOT NULL THEN
        final_template_code := template_code;
    ELSIF temp_password IS NOT NULL AND activation_token IS NOT NULL THEN
        final_template_code := 'TEMPLATE_WELCOME_COMPLETE';
    ELSIF temp_password IS NOT NULL THEN
        final_template_code := 'TEMPLATE_WELCOME_PASSWORD';
    ELSIF activation_token IS NOT NULL THEN
        final_template_code := 'TEMPLATE_WELCOME_ACTIVATION';
    ELSE
        final_template_code := 'TEMPLATE_WELCOME_BASIC';
    END IF;
    
    -- Insert webhook queue entry to trigger welcome email
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        'auth_users',
        'SEND_WELCOME',
        jsonb_build_object(
            'email', user_email,
            'full_name', COALESCE(user_name, user_profile.full_name, 'User'),
            'temp_password', COALESCE(temp_password, ''),
            'activation_token', COALESCE(activation_token, ''),
            'redirect_url', redirect_url,
            'template_code', final_template_code,
            'user_role', COALESCE(user_profile.role, 'user'),
            'webhook_type', 'sendmail',
            'n8n_webhook_trigger', true
        ),
        NOW(),
        false
    );
    
    RETURN TRUE;
EXCEPTION WHEN others THEN
    RAISE WARNING 'Failed to queue welcome email for %: %', user_email, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- NOTE: Không thay đổi gì với auto_email_trigger function cho ứng viên
-- Function này đã hoạt động tốt và sẽ được giữ nguyên
-- Chỉ thêm comment để ghi nhận rằng nó sẽ tiếp tục hoạt động với hệ thống hiện tại

-- Function to get webhook entries for n8n processing
CREATE OR REPLACE FUNCTION public.get_pending_webhooks(
    operation_filter TEXT DEFAULT NULL,
    limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    table_name VARCHAR,
    operation VARCHAR,
    payload JSONB,
    created_at TIMESTAMPTZ,
    attempts INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        wq.id,
        wq.table_name,
        wq.operation,
        wq.payload,
        wq.created_at,
        wq.attempts
    FROM public.webhook_queue wq
    WHERE wq.processed = false
    AND (operation_filter IS NULL OR wq.operation = operation_filter)
    AND wq.attempts < wq.max_attempts
    ORDER BY wq.created_at ASC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Function to mark webhook as processed
CREATE OR REPLACE FUNCTION public.mark_webhook_processed(
    webhook_id UUID,
    success BOOLEAN DEFAULT true,
    error_msg TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    IF success THEN
        UPDATE public.webhook_queue 
        SET processed = true, 
            processed_at = NOW(),
            error_message = NULL
        WHERE id = webhook_id;
    ELSE
        UPDATE public.webhook_queue 
        SET attempts = attempts + 1,
            error_message = error_msg,
            processed = CASE 
                WHEN attempts + 1 >= max_attempts THEN true 
                ELSE false 
            END,
            processed_at = CASE 
                WHEN attempts + 1 >= max_attempts THEN NOW() 
                ELSE NULL 
            END
        WHERE id = webhook_id;
    END IF;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Add comments for documentation
COMMENT ON FUNCTION public.get_pending_webhooks(TEXT, INTEGER) IS
'Retrieves pending webhook entries for n8n processing with optional filtering';

COMMENT ON FUNCTION public.mark_webhook_processed(UUID, BOOLEAN, TEXT) IS
'Marks webhook entry as processed or increments retry attempts';

-- Create view for webhook monitoring
CREATE OR REPLACE VIEW public.webhook_queue_status AS
SELECT 
    operation,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE processed = false) as pending_count,
    COUNT(*) FILTER (WHERE processed = true) as processed_count,
    COUNT(*) FILTER (WHERE attempts >= max_attempts AND processed = false) as failed_count,
    AVG(EXTRACT(EPOCH FROM (processed_at - created_at))::numeric) FILTER (WHERE processed = true) as avg_processing_time_seconds
FROM public.webhook_queue
GROUP BY operation
ORDER BY operation;