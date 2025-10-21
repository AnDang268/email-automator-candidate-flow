-- Remove overly permissive RLS policies on email_logs table that expose email communication records

-- Drop policies that allow unrestricted access
DROP POLICY IF EXISTS "email_logs_allow_authenticated" ON public.email_logs;
DROP POLICY IF EXISTS "frontend_email_logs_read" ON public.email_logs;
DROP POLICY IF EXISTS "backup_service_role_delete_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "backup_service_role_insert_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "backup_service_role_select_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "backup_service_role_update_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "ultimate_service_role_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "email_logs_modify_consolidated" ON public.email_logs;
DROP POLICY IF EXISTS "email_logs_select_consolidated" ON public.email_logs;
DROP POLICY IF EXISTS "candidates_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "hr_admin_email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "hr_staff_email_logs" ON public.email_logs;

-- Keep only the secure policies that properly restrict access:
-- 1. "Secure email_logs access" - allows role-based access
-- 2. "Secure email_logs delete" - admin only
-- 3. "Secure email_logs insert" - admin/hr_admin/service_role only  
-- 4. "Secure email_logs select" - proper role-based selection
-- 5. "Secure email_logs update" - admin/hr_admin only
-- 6. "System admin email_logs access" - system admin access

-- Add a system-only service role policy for backend operations
CREATE POLICY "service_role_email_logs_system_only" 
ON public.email_logs 
FOR ALL 
TO service_role
USING (true)
WITH CHECK (true);