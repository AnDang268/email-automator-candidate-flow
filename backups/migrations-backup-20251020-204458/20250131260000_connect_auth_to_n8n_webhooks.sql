-- Connect Supabase Auth events to N8N webhook system
-- This migration ensures auth emails go through our N8N template system

-- 1. Create trigger to automatically send activation emails when new users sign up
CREATE OR REPLACE FUNCTION public.handle_new_user_signup() 
RETURNS TRIGGER AS $$
BEGIN
    -- Insert webhook queue entry for user activation email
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
            'email', NEW.email,
            'full_name', COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
            'user_id', NEW.id,
            'confirmation_token', NEW.confirmation_token,
            'redirect_url', 'https://hrflow.kienthanhtin.com/auth',
            'template_code', 'TEMPLATE_USER_ACTIVATION',
            'webhook_type', 'auth_email',
            'n8n_webhook_trigger', true
        ),
        NOW(),
        false
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 2. Create trigger that fires when new user is created in auth.users
CREATE OR REPLACE TRIGGER trigger_new_user_signup
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user_signup();

-- 3. Create function to handle password reset emails
CREATE OR REPLACE FUNCTION public.send_custom_password_reset_email(user_email TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
    reset_token TEXT;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email AND is_active = true;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found or inactive: %', user_email;
    END IF;
    
    -- Generate a simple reset token (in production, use more secure method)
    reset_token := encode(gen_random_bytes(32), 'base64');
    
    -- Insert webhook queue entry for password reset email
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        'auth_users',
        'SEND_PASSWORD_RESET',
        jsonb_build_object(
            'email', user_email,
            'full_name', user_profile.full_name,
            'reset_token', reset_token,
            'reset_url', 'https://hrflow.kienthanhtin.com/auth?reset=' || reset_token,
            'template_code', 'TEMPLATE_PASSWORD_RESET',
            'webhook_type', 'auth_email',
            'n8n_webhook_trigger', true
        ),
        NOW(),
        false
    );
    
    RETURN TRUE;
EXCEPTION WHEN others THEN
    RAISE WARNING 'Failed to queue password reset email for %: %', user_email, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 4. Ensure auth templates are in email_templates table
INSERT INTO public.email_templates (template_code, template_name, subject_template, body_template, is_active, created_by)
VALUES 
(
    'TEMPLATE_USER_ACTIVATION',
    'Kích hoạt tài khoản người dùng',
    'Chào mừng {{full_name}} - Kích hoạt tài khoản của bạn',
    'Use existing template from emailTemplateContent.ts',
    true,
    'system'
),
(
    'TEMPLATE_PASSWORD_RESET', 
    'Đặt lại mật khẩu',
    'Yêu cầu đặt lại mật khẩu - {{full_name}}',
    'Use existing template from emailTemplateContent.ts',
    true,
    'system'
),
(
    'TEMPLATE_FORGOT_PASSWORD',
    'Quên mật khẩu',
    'Hướng dẫn khôi phục mật khẩu - {{full_name}}',
    'Use existing template from emailTemplateContent.ts', 
    true,
    'system'
)
ON CONFLICT (template_code) DO UPDATE SET
    template_name = EXCLUDED.template_name,
    subject_template = EXCLUDED.subject_template,
    updated_at = NOW();

-- 5. Grant necessary permissions
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT SELECT ON auth.users TO authenticated;

COMMENT ON FUNCTION public.handle_new_user_signup() IS 'Automatically triggers activation email via N8N when new user signs up';
COMMENT ON FUNCTION public.send_custom_password_reset_email(TEXT) IS 'Sends password reset email via N8N webhook system';
COMMENT ON TRIGGER trigger_new_user_signup ON auth.users IS 'Triggers activation email for new user signups'; 