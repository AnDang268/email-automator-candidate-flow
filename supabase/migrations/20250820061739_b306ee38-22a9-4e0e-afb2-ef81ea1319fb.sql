-- PHASE 3: Fix remaining functions with missing search_path

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_batch_stats()
RETURNS TABLE(total_documents bigint, single_processed bigint, batch_processed bigint, today_processed bigint, pending_files bigint)
LANGUAGE plpgsql
SET search_path = 'public', 'pg_temp'
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_documents,
        COUNT(*) FILTER (WHERE processing_type = 'single') as single_processed,
        COUNT(*) FILTER (WHERE processing_type = 'batch') as batch_processed,
        COUNT(*) FILTER (WHERE DATE(processed_at) = CURRENT_DATE) as today_processed,
        0::BIGINT as pending_files
    FROM documents;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_n8n_on_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
BEGIN
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        TG_TABLE_NAME,
        TG_OP,
        jsonb_build_object(
            'old_record', to_jsonb(OLD),
            'new_record', to_jsonb(NEW),
            'timestamp', NOW()
        ),
        NOW(),
        false
    );
    
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_email_automation_health()
RETURNS TABLE(health_status text, total_emails_24h bigint, successful_emails_24h bigint, failed_emails_24h bigint, success_rate numeric, last_check timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
DECLARE
    total_count BIGINT;
    success_count BIGINT;
    failed_count BIGINT;
    rate NUMERIC;
BEGIN
    SELECT 
        COUNT(*),
        COUNT(*) FILTER (WHERE status = 'SENT'),
        COUNT(*) FILTER (WHERE status = 'FAILED')
    INTO total_count, success_count, failed_count
    FROM public.email_logs
    WHERE sent_at >= NOW() - INTERVAL '24 hours';
    
    rate := CASE 
        WHEN total_count > 0 THEN ROUND((success_count::NUMERIC / total_count) * 100, 2)
        ELSE 0 
    END;
    
    health_status := CASE
        WHEN rate >= 95 THEN 'EXCELLENT'
        WHEN rate >= 85 THEN 'GOOD'
        WHEN rate >= 70 THEN 'WARNING'
        ELSE 'CRITICAL'
    END;
    
    total_emails_24h := total_count;
    successful_emails_24h := success_count;
    failed_emails_24h := failed_count;
    success_rate := rate;
    last_check := NOW();
    
    RETURN NEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.test_admin_access()
RETURNS TABLE(candidates_count bigint, applications_count bigint, profiles_count bigint, admin_role text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
DECLARE
    admin_user_id uuid;
    admin_user_role text;
BEGIN
    -- Get admin user info
    SELECT id INTO admin_user_id FROM auth.users WHERE email = 'andang0376435133@gmail.com' LIMIT 1;
    SELECT role INTO admin_user_role FROM public.profiles WHERE id = admin_user_id;
    
    -- Count records (this will respect RLS)
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM public.candidates)::bigint,
        (SELECT COUNT(*) FROM public.applications)::bigint, 
        (SELECT COUNT(*) FROM public.candidate_profiles)::bigint,
        admin_user_role;
END;
$function$;

CREATE OR REPLACE FUNCTION public.audit_table_security()
RETURNS TABLE(table_name text, has_rls boolean, policy_count bigint, security_status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        t.tablename::text,
        t.rowsecurity,
        COALESCE(p.policy_count, 0),
        CASE 
            WHEN NOT t.rowsecurity THEN 'HIGH RISK: No RLS'
            WHEN t.rowsecurity AND COALESCE(p.policy_count, 0) = 0 THEN 'HIGH RISK: RLS enabled but no policies'
            WHEN t.rowsecurity AND COALESCE(p.policy_count, 0) < 4 THEN 'MEDIUM RISK: Incomplete policies'
            ELSE 'OK'
        END
    FROM pg_tables t
    LEFT JOIN (
        SELECT 
            schemaname, tablename, 
            COUNT(*) as policy_count
        FROM pg_policies 
        WHERE schemaname = 'public'
        GROUP BY schemaname, tablename
    ) p ON t.schemaname = p.schemaname AND t.tablename = p.tablename
    WHERE t.schemaname = 'public'
    AND t.tablename NOT LIKE 'pg_%'
    ORDER BY t.tablename;
END;
$function$;