-- CRITICAL SECURITY FIXES - Phase 3: Fix remaining RLS and search_path issues

-- Enable RLS on email_logs table
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- Fix all functions to have proper search_path (these are the ones detected by linter)
CREATE OR REPLACE FUNCTION public.halfvec_typmod_in(cstring[])
RETURNS integer
LANGUAGE c
IMMUTABLE PARALLEL SAFE STRICT
SET search_path = public, pg_temp
AS '$libdir/vector', 'halfvec_typmod_in';

CREATE OR REPLACE FUNCTION public.sparsevec_typmod_in(cstring[])
RETURNS integer
LANGUAGE c
IMMUTABLE PARALLEL SAFE STRICT
SET search_path = public, pg_temp
AS '$libdir/vector', 'sparsevec_typmod_in';

CREATE OR REPLACE FUNCTION public.vector_typmod_in(cstring[])
RETURNS integer
LANGUAGE c
IMMUTABLE PARALLEL SAFE STRICT
SET search_path = public, pg_temp
AS '$libdir/vector', 'vector_typmod_in';

CREATE OR REPLACE FUNCTION public.ivfflathandler(internal)
RETURNS index_am_handler
LANGUAGE c
SET search_path = public, pg_temp
AS '$libdir/vector', 'ivfflathandler';

CREATE OR REPLACE FUNCTION public.hnswhandler(internal)
RETURNS index_am_handler
LANGUAGE c
SET search_path = public, pg_temp
AS '$libdir/vector', 'hnswhandler';

-- Update existing application and profile functions to use secure search paths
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

-- Update email automation function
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