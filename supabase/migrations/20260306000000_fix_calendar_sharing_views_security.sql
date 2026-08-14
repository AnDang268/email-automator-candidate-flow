-- Migration to fix calendar sharing views security vulnerabilities
-- Recreate views to be SECURITY INVOKER instead of SECURITY DEFINER 
-- to comply with Supabase security guidelines and Advisor alerts.

-- Drop the vulnerable views first
DROP VIEW IF EXISTS "public"."my_shared_calendars" CASCADE;
DROP VIEW IF EXISTS "public"."calendars_shared_with_me" CASCADE;

-- Recreate my_shared_calendars as SECURITY INVOKER
CREATE OR REPLACE VIEW "public"."my_shared_calendars" WITH (security_invoker = true) AS
SELECT
  cs.*,
  p.full_name as shared_with_name,
  p.email as shared_with_email
FROM public.calendar_shares cs
LEFT JOIN public.profiles p ON p.id = cs.shared_with_user_id
WHERE cs.calendar_owner_id = auth.uid()
  AND cs.status = 'active'
ORDER BY cs.shared_at DESC;

-- Recreate calendars_shared_with_me as SECURITY INVOKER
CREATE OR REPLACE VIEW "public"."calendars_shared_with_me" WITH (security_invoker = true) AS
SELECT
  cs.*,
  p.full_name as owner_name,
  p.email as owner_email
FROM public.calendar_shares cs
LEFT JOIN public.profiles p ON p.id = cs.calendar_owner_id
WHERE cs.shared_with_user_id = auth.uid()
  AND cs.status = 'active'
  AND (cs.expires_at IS NULL OR cs.expires_at > NOW())
ORDER BY cs.shared_at DESC;

-- Regrant select permissions to authenticated users
GRANT SELECT ON "public"."my_shared_calendars" TO authenticated;
GRANT SELECT ON "public"."calendars_shared_with_me" TO authenticated;
