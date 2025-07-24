-- Create function to send activation email when new user is created
CREATE OR REPLACE FUNCTION public.send_activation_email_on_signup()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert webhook queue entry to trigger email sending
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
            'user_id', NEW.id,
            'email', NEW.email,
            'full_name', NEW.full_name,
            'template_code', 'TEMPLATE_USER_ACTIVATION',
            'redirect_url', 'https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/auth'
        ),
        NOW(),
        false
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger that fires when a new profile is created (which happens after user signup)
CREATE TRIGGER trigger_send_activation_email
    AFTER INSERT ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.send_activation_email_on_signup();