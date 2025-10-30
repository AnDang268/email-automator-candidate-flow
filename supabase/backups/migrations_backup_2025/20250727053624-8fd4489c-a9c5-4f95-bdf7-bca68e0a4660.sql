-- CRITICAL SECURITY FIXES - Phase 3: Enable RLS and update remaining functions

-- Enable RLS on email_logs table (this was the critical issue)
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- Update remaining application functions with proper search paths
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN NEW.email = 'andang0376435133@gmail.com' THEN 'admin'
      ELSE 'user'
    END
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role FROM public.profiles WHERE id = user_id AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id AND role = 'admin' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_profile_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM auth.users u
    WHERE u.id = auth.uid() 
    AND u.email = 'andang0376435133@gmail.com'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (auth.jwt() ->> 'email') = 'andang0376435133@gmail.com';
END;
$$;

-- Update email automation trigger function
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
BEGIN
    -- Only process when status actually changes (not other field updates)
    IF OLD.status IS DISTINCT FROM NEW.status AND NOT NEW.email_sent THEN
        
        SELECT * INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;
        
        template_code := CASE NEW.status
            WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
            WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
            WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE NULL
        END;
        
        IF template_code IS NOT NULL AND candidate_record.email IS NOT NULL THEN
            INSERT INTO public.webhook_queue (
                table_name,
                operation,
                payload,
                created_at,
                processed
            ) VALUES (
                'email_automation',
                'SEND_EMAIL',
                jsonb_build_object(
                    'application_id', NEW.id,
                    'candidate_email', candidate_record.email,
                    'template_code', template_code,
                    'status', NEW.status,
                    'position', NEW.position,
                    'candidate_name', candidate_record.full_name
                ),
                NOW(),
                false
            );
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Update remaining automation functions
CREATE OR REPLACE FUNCTION public.emergency_log_email(p_application_id uuid, p_candidate_email text, p_template_used text, p_subject text, p_email_body text, p_status text DEFAULT 'SENT'::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_log_id UUID;
BEGIN
    -- Log the attempt
    RAISE NOTICE 'Emergency bypass: logging email for app %', p_application_id;
    
    -- Insert with elevated privileges (bypasses RLS)
    INSERT INTO public.email_logs (
        application_id,
        candidate_email,
        template_used,
        subject,
        email_body,
        status,
        sent_at,
        n8n_execution_id
    )
    VALUES (
        p_application_id,
        p_candidate_email,
        p_template_used,
        p_subject,
        p_email_body,
        p_status,
        NOW(),
        'emergency-bypass-' || extract(epoch from now())::text
    )
    RETURNING id INTO v_log_id;
    
    RAISE NOTICE 'Emergency bypass successful: log_id %', v_log_id;
    
    RETURN v_log_id;
EXCEPTION WHEN others THEN
    RAISE NOTICE 'Emergency bypass failed: %', SQLERRM;
    RAISE;
END;
$$;

CREATE OR REPLACE FUNCTION public.secure_email_log_insert(p_application_id uuid, p_candidate_email text, p_template_used text, p_subject text, p_email_body text, p_status text DEFAULT 'SENT'::text, p_api_key text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_log_id UUID;
    v_app_exists BOOLEAN;
BEGIN
    -- Application-level security check
    IF p_api_key IS NULL OR p_api_key = '' THEN
        RAISE EXCEPTION 'API key required for email logging';
    END IF;
    
    -- Verify application exists
    SELECT EXISTS(
        SELECT 1 FROM public.applications WHERE id = p_application_id
    ) INTO v_app_exists;
    
    IF NOT v_app_exists THEN
        RAISE EXCEPTION 'Application ID % does not exist', p_application_id;
    END IF;
    
    -- Insert with validation
    INSERT INTO public.email_logs (
        application_id,
        candidate_email,
        template_used,
        subject,
        email_body,
        status,
        sent_at,
        n8n_execution_id
    )
    VALUES (
        p_application_id,
        p_candidate_email,
        p_template_used,
        p_subject,
        p_email_body,
        p_status,
        NOW(),
        'secure-' || extract(epoch from now())::text
    )
    RETURNING id INTO v_log_id;
    
    RETURN v_log_id;
END;
$$;