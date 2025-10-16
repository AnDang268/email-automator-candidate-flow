-- Create function to trigger password reset email
CREATE OR REPLACE FUNCTION public.trigger_password_reset_email(user_email TEXT, reset_token TEXT, redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth')
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email AND is_active = true;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found: %', user_email;
    END IF;
    
    -- Insert webhook queue entry to trigger password reset email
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
            'redirect_url', redirect_url,
            'template_code', 'TEMPLATE_PASSWORD_RESET'
        ),
        NOW(),
        false
    );
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to trigger forgot password email
CREATE OR REPLACE FUNCTION public.trigger_forgot_password_email(user_email TEXT, reset_token TEXT, redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth')
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email AND is_active = true;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found: %', user_email;
    END IF;
    
    -- Insert webhook queue entry to trigger forgot password email
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        'auth_users',
        'SEND_FORGOT_PASSWORD',
        jsonb_build_object(
            'email', user_email,
            'full_name', user_profile.full_name,
            'reset_token', reset_token,
            'redirect_url', redirect_url,
            'template_code', 'TEMPLATE_FORGOT_PASSWORD'
        ),
        NOW(),
        false
    );
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;