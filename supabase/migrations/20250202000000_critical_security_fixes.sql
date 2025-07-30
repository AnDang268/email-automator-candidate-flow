-- CRITICAL SECURITY FIXES - Phase 1: Database Security Implementation
-- This migration addresses the most critical security vulnerabilities identified

-- Enable RLS on webhook_queue table (CRITICAL - was missing RLS)
ALTER TABLE public.webhook_queue ENABLE ROW LEVEL SECURITY;

-- Enable RLS on webhook_config table (CRITICAL - was missing RLS)
ALTER TABLE public.webhook_config ENABLE ROW LEVEL SECURITY;

-- Create secure RLS policies for webhook_queue
CREATE POLICY "webhook_queue_select_policy" ON public.webhook_queue
FOR SELECT TO authenticated
USING (
  -- Only admins, HR admins, and service role can view webhook queue
  auth.jwt() ->> 'role' = 'service_role' OR
  get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin') OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

CREATE POLICY "webhook_queue_insert_policy" ON public.webhook_queue
FOR INSERT TO authenticated
WITH CHECK (
  -- Only service role and HR admins can insert
  auth.jwt() ->> 'role' = 'service_role' OR
  get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin') OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

CREATE POLICY "webhook_queue_update_policy" ON public.webhook_queue
FOR UPDATE TO authenticated
USING (
  -- Only service role and HR admins can update
  auth.jwt() ->> 'role' = 'service_role' OR
  get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin') OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Create secure RLS policies for webhook_config
CREATE POLICY "webhook_config_admin_only" ON public.webhook_config
FOR ALL TO authenticated
USING (
  -- Only admins and service role can access webhook config
  auth.jwt() ->> 'role' = 'service_role' OR
  get_user_role_secure(auth.uid()) = 'admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
)
WITH CHECK (
  auth.jwt() ->> 'role' = 'service_role' OR
  get_user_role_secure(auth.uid()) = 'admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Fix all database functions with missing search_path security
CREATE OR REPLACE FUNCTION public.get_user_role_secure(user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
DECLARE
    user_role TEXT;
BEGIN
    IF user_id IS NULL THEN
        RETURN 'anonymous';
    END IF;
    
    SELECT role INTO user_role
    FROM public.profiles
    WHERE id = user_id;
    
    RETURN COALESCE(user_role, 'user');
END;
$$;

-- Enhanced email validation function with security checks
CREATE OR REPLACE FUNCTION public.validate_email_secure(email_address TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
BEGIN
    -- Basic email format validation
    IF email_address IS NULL OR email_address = '' THEN
        RETURN FALSE;
    END IF;
    
    -- Regex validation for email format
    IF NOT (email_address ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') THEN
        RETURN FALSE;
    END IF;
    
    -- Length validation (RFC 5321 limit)
    IF length(email_address) > 320 THEN
        RETURN FALSE;
    END IF;
    
    -- Check for suspicious patterns that might indicate XSS attempts
    IF email_address ~* '(script|javascript|vbscript|onload|onerror|<|>)' THEN
        RETURN FALSE;
    END IF;
    
    RETURN TRUE;
END;
$$;

-- Security event logging function
CREATE OR REPLACE FUNCTION public.log_security_event(
    event_type TEXT,
    user_id UUID,
    event_data JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
BEGIN
    INSERT INTO public.security_audit_log (
        event_type,
        user_id,
        event_data,
        ip_address,
        user_agent,
        created_at
    ) VALUES (
        event_type,
        user_id,
        event_data,
        COALESCE(current_setting('request.headers')::JSONB->>'x-forwarded-for', 'unknown'),
        COALESCE(current_setting('request.headers')::JSONB->>'user-agent', 'unknown'),
        NOW()
    );
EXCEPTION WHEN OTHERS THEN
    -- Don't fail the main operation if logging fails
    RAISE WARNING 'Failed to log security event: %', SQLERRM;
END;
$$;

-- Create security audit log table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.security_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL,
    user_id UUID,
    event_data JSONB DEFAULT '{}'::JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on security audit log
ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins can view security logs
CREATE POLICY "security_audit_log_admin_only" ON public.security_audit_log
FOR ALL TO authenticated
USING (
    auth.jwt() ->> 'role' = 'service_role' OR
    get_user_role_secure(auth.uid()) = 'admin' OR
    (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Update call_n8n_webhook function with proper search_path
CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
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
            -- Prepare payload for n8n with input validation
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
                'timestamp', NOW()
            );
            
            -- Validate critical fields before sending
            IF payload->>'candidate_email' IS NOT NULL AND 
               NOT validate_email_secure(payload->>'candidate_email') THEN
                RAISE WARNING 'Invalid email in webhook payload: %', payload->>'candidate_email';
                RETURN NEW;
            END IF;
            
            -- Call n8n webhook
            BEGIN
                SELECT status, content INTO response_status, response_body
                FROM http((
                    'POST',
                    webhook_config.url,
                    ARRAY[]::http_header[],
                    'application/json',
                    payload::TEXT
                ));
                
                -- Log successful webhook call
                RAISE NOTICE 'Called n8n webhook for email queue: webhook_id=%, status=%, response=%', 
                    NEW.id, response_status, response_body;
                    
                -- If webhook call failed, log error but don't fail the transaction
                IF response_status < 200 OR response_status >= 300 THEN
                    RAISE WARNING 'N8n webhook call failed: status=%, response=%', response_status, response_body;
                END IF;
            EXCEPTION WHEN OTHERS THEN
                RAISE WARNING 'Exception calling n8n webhook: %', SQLERRM;
            END;
        ELSE
            RAISE WARNING 'No active webhook configuration found for n8n_hr_automation';
        END IF;
        
    END IF;
    
    RETURN NEW;
END;
$$;

-- Update handle_new_user function with proper search_path
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
BEGIN
    -- Validate email before inserting
    IF NEW.email IS NOT NULL AND NOT validate_email_secure(NEW.email) THEN
        RAISE EXCEPTION 'Invalid email address format: %', NEW.email;
    END IF;
    
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id, 
        NEW.email, 
        COALESCE(NEW.raw_user_meta_data->>'full_name', '')
    );
    
    -- Log user creation
    PERFORM log_security_event('USER_CREATED', NEW.id, 
        jsonb_build_object('email', NEW.email, 'created_at', NOW()));
    
    RETURN NEW;
END;
$$;

-- Grant appropriate permissions
GRANT SELECT ON public.security_audit_log TO authenticated;
GRANT ALL ON public.security_audit_log TO service_role;

-- Create indexes for security audit log performance
CREATE INDEX IF NOT EXISTS idx_security_audit_log_user_id ON public.security_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_event_type ON public.security_audit_log(event_type);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_created_at ON public.security_audit_log(created_at);

-- Add comments for documentation
COMMENT ON TABLE public.security_audit_log IS 'Security audit log for tracking security-relevant events';
COMMENT ON FUNCTION public.validate_email_secure(TEXT) IS 'Secure email validation with XSS protection';
COMMENT ON FUNCTION public.log_security_event(TEXT, UUID, JSONB) IS 'Logs security events for audit trail';
COMMENT ON FUNCTION public.get_user_role_secure(UUID) IS 'Securely retrieves user role with search_path protection';

-- Final security check: Ensure all critical tables have RLS enabled
DO $$
DECLARE
    table_record RECORD;
    rls_enabled BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename IN ('webhook_queue', 'webhook_config', 'security_audit_log')
    LOOP
        SELECT relrowsecurity INTO rls_enabled
        FROM pg_class c
        JOIN pg_namespace n ON c.relnamespace = n.oid
        WHERE n.nspname = 'public' AND c.relname = table_record.tablename;
        
        IF NOT rls_enabled THEN
            RAISE EXCEPTION 'CRITICAL SECURITY ERROR: Table % does not have RLS enabled!', table_record.tablename;
        ELSE
            RAISE NOTICE 'Security check passed: Table % has RLS enabled', table_record.tablename;
        END IF;
    END LOOP;
END;
$$;