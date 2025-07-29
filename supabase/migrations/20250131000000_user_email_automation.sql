-- User Email Automation Migration
-- Adds functions and triggers for sending emails when users are created
-- Includes: activation emails, temporary passwords, welcome emails

-- Function to trigger user activation email
CREATE OR REPLACE FUNCTION public.trigger_user_activation_email(
    user_email TEXT, 
    user_name TEXT,
    activation_token TEXT DEFAULT NULL,
    redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth'
)
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email;
    
    IF NOT FOUND THEN
        -- Log warning but continue - profile might be created shortly after
        RAISE NOTICE 'User profile not found for activation email: %', user_email;
    END IF;
    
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
            'template_code', 'TEMPLATE_USER_ACTIVATION'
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

-- Function to trigger temporary password email for new users
CREATE OR REPLACE FUNCTION public.trigger_user_password_email(
    user_email TEXT,
    user_name TEXT,
    temp_password TEXT,
    redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth'
)
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email;
    
    IF NOT FOUND THEN
        RAISE NOTICE 'User profile not found for password email: %', user_email;
    END IF;
    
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
            'template_code', 'TEMPLATE_TEMP_PASSWORD'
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

-- Function to trigger welcome email with both activation and password
CREATE OR REPLACE FUNCTION public.trigger_user_welcome_email(
    user_email TEXT,
    user_name TEXT,
    temp_password TEXT DEFAULT NULL,
    activation_token TEXT DEFAULT NULL,
    redirect_url TEXT DEFAULT 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth'
)
RETURNS BOOLEAN AS $$
DECLARE
    user_profile RECORD;
    template_to_use TEXT;
BEGIN
    -- Get user profile information
    SELECT * INTO user_profile 
    FROM public.profiles 
    WHERE email = user_email;
    
    -- Determine which template to use based on available data
    IF temp_password IS NOT NULL AND activation_token IS NOT NULL THEN
        template_to_use := 'TEMPLATE_WELCOME_COMPLETE';
    ELSIF temp_password IS NOT NULL THEN
        template_to_use := 'TEMPLATE_WELCOME_PASSWORD';
    ELSIF activation_token IS NOT NULL THEN
        template_to_use := 'TEMPLATE_WELCOME_ACTIVATION';
    ELSE
        template_to_use := 'TEMPLATE_WELCOME_BASIC';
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
            'template_code', template_to_use,
            'user_role', COALESCE(user_profile.role, 'user')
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

-- Trigger function for new user profile creation
CREATE OR REPLACE FUNCTION public.auto_user_email_trigger()
RETURNS TRIGGER AS $$
DECLARE
    auth_user RECORD;
BEGIN
    -- Only trigger for new user profiles (INSERT operations)
    IF TG_OP = 'INSERT' THEN
        -- Get auth user information
        SELECT * INTO auth_user
        FROM auth.users
        WHERE id = NEW.id;
        
        -- Skip admin users from automated emails
        IF NEW.role != 'admin' THEN
            -- Trigger welcome email (can be customized based on requirements)
            PERFORM public.trigger_user_welcome_email(
                NEW.email,
                NEW.full_name,
                NULL, -- temp_password - will be set by your application
                NULL, -- activation_token - will be set by your application  
                'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth'
            );
        END IF;
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Create trigger for profiles table
DROP TRIGGER IF EXISTS trigger_auto_user_email ON public.profiles;
CREATE TRIGGER trigger_auto_user_email
    AFTER INSERT ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_user_email_trigger();

-- Add comment for documentation
COMMENT ON TRIGGER trigger_auto_user_email ON public.profiles IS 
'Triggers welcome/activation emails when new user profiles are created';

COMMENT ON FUNCTION public.trigger_user_activation_email(TEXT, TEXT, TEXT, TEXT) IS
'Queues activation email for user account activation';

COMMENT ON FUNCTION public.trigger_user_password_email(TEXT, TEXT, TEXT, TEXT) IS
'Queues temporary password email for new users';

COMMENT ON FUNCTION public.trigger_user_welcome_email(TEXT, TEXT, TEXT, TEXT, TEXT) IS
'Queues welcome email with activation and/or password information';