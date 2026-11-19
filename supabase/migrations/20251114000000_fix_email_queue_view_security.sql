-- Migration: fix_view_security_definer_issues
-- Purpose: Fix SECURITY DEFINER issues by recreating all views with SECURITY INVOKER
-- Date: 2025-11-14
-- Issue: Multiple views are missing explicit SECURITY INVOKER clause
--        Views should enforce RLS policies of the querying user, not the view creator
-- Affected views:
--   1. v_email_queue_status
--   2. user_all_permissions
--   3. contracts_expiring_soon
--   4. assets_warranty_expiring
--   5. ai_providers_config

-- ============================================================================
-- 1. FIX: v_email_queue_status
-- ============================================================================

DROP VIEW IF EXISTS public.v_email_queue_status;

-- Recreate the view with explicit SECURITY INVOKER
CREATE OR REPLACE VIEW public.v_email_queue_status
WITH (security_invoker=true) AS
SELECT
  wq.id AS webhook_id,
  wq.created_at,
  wq.processed,
  wq.processed_at,
  wq.attempts,
  wq.max_attempts,
  wq.error_message,

  -- Email status based on processed flag
  CASE
    WHEN wq.processed = true AND wq.error_message IS NULL THEN 'SENT'
    WHEN wq.processed = true AND wq.error_message IS NOT NULL THEN 'FAILED'
    WHEN wq.processed = false THEN 'PENDING'
    ELSE 'UNKNOWN'
  END AS email_status,

  -- Extract data from payload JSONB
  wq.payload->>'candidate_email' AS candidate_email,
  wq.payload->>'candidate_name' AS candidate_name,
  wq.payload->>'position' AS position,
  wq.payload->>'status_from' AS status_from,
  wq.payload->>'target_status' AS target_status,
  wq.payload->>'template_code' AS template_code,

  -- Health status indicators
  CASE
    WHEN wq.attempts >= wq.max_attempts THEN 'CRITICAL'
    WHEN wq.attempts > (wq.max_attempts / 2) THEN 'WARNING'
    ELSE 'HEALTHY'
  END AS health_status,

  -- Stats from email_logs for last 24h
  (SELECT COUNT(*) FROM email_logs WHERE created_at >= NOW() - INTERVAL '24 hours') AS total_emails_24h,
  (SELECT COUNT(*) FROM email_logs WHERE created_at >= NOW() - INTERVAL '24 hours' AND status = 'SENT') AS successful_emails_24h,
  (SELECT COUNT(*) FROM email_logs WHERE created_at >= NOW() - INTERVAL '24 hours' AND status = 'FAILED') AS failed_emails_24h,

  -- Success rate calculation
  CASE
    WHEN (SELECT COUNT(*) FROM email_logs WHERE created_at >= NOW() - INTERVAL '24 hours') > 0
    THEN ROUND(
      (SELECT COUNT(*) FROM email_logs WHERE created_at >= NOW() - INTERVAL '24 hours' AND status = 'SENT')::NUMERIC
      / (SELECT COUNT(*) FROM email_logs WHERE created_at >= NOW() - INTERVAL '24 hours')::NUMERIC
      * 100,
      2
    )
    ELSE 0
  END AS success_rate,

  NOW() AS last_check

FROM webhook_queue wq
WHERE wq.operation = 'SEND_EMAIL' OR wq.table_name = 'applications'
ORDER BY wq.created_at DESC;

-- Grant permissions
GRANT SELECT ON public.v_email_queue_status TO authenticated;
GRANT SELECT ON public.v_email_queue_status TO anon;

-- Add comment
COMMENT ON VIEW public.v_email_queue_status IS 'Email queue status monitoring view with SECURITY INVOKER for proper RLS enforcement';


-- ============================================================================
-- 2. FIX: user_all_permissions
-- ============================================================================

DROP VIEW IF EXISTS user_all_permissions CASCADE;

CREATE OR REPLACE VIEW user_all_permissions
WITH (security_invoker=true) AS
SELECT
    p.id as user_id,
    p.email,
    p.role_code,
    'basic_access' as permission_code,
    'Basic System Access' as permission_name,
    'system' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code IS NOT NULL

UNION ALL

-- HR Admin permissions
SELECT
    p.id as user_id,
    p.email,
    p.role_code,
    'hr_admin' as permission_code,
    'HR Administration' as permission_name,
    'hr' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code IN ('super_admin', 'hr_admin')

UNION ALL

-- Vote Show permissions
SELECT
    p.id as user_id,
    p.email,
    p.role_code,
    'vote_show_admin' as permission_code,
    'Vote Show Administration' as permission_name,
    'vote_show' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code IN ('super_admin', 'hr_admin')

UNION ALL

-- System admin permissions
SELECT
    p.id as user_id,
    p.email,
    p.role_code,
    'system_admin' as permission_code,
    'System Administration' as permission_name,
    'system' as module,
    true as has_permission,
    'role_based' as permission_source
FROM profiles p
WHERE p.is_active = true AND p.role_code = 'super_admin';

-- Grant permissions
GRANT SELECT ON user_all_permissions TO authenticated;

COMMENT ON VIEW user_all_permissions IS 'User permissions view with SECURITY INVOKER for proper RLS enforcement';


-- ============================================================================
-- 3. FIX: contracts_expiring_soon
-- ============================================================================

DROP VIEW IF EXISTS contracts_expiring_soon CASCADE;

CREATE OR REPLACE VIEW contracts_expiring_soon
WITH (security_invoker=true) AS
SELECT
    c.id,
    c.contract_number,
    c.contract_title,
    c.counterparty_name,
    c.end_date,
    c.days_until_expiry,
    c.contract_owner,
    c.contract_owner_email,
    c.contract_owner_name,
    c.department,
    c.department_manager_email,
    c.notification_recipients,
    c.notify_before_days,
    c.last_notification_sent_at,
    c.notification_enabled,
    c.assigned_user,
    c.registered_phone,
    c.ssl_certificate_expiry,
    u.email as owner_user_email,
    u.raw_user_meta_data->>'full_name' as owner_full_name
FROM contracts c
LEFT JOIN auth.users u ON c.contract_owner = u.id
WHERE
    c.status = 'ACTIVE'
    AND c.notification_enabled = true
    AND c.days_until_expiry IS NOT NULL
    AND c.days_until_expiry <= c.notify_before_days
    AND c.days_until_expiry > 0
ORDER BY c.days_until_expiry ASC;

COMMENT ON VIEW contracts_expiring_soon IS 'Contracts expiring soon with SECURITY INVOKER for proper RLS enforcement';


-- ============================================================================
-- 4. FIX: assets_warranty_expiring
-- ============================================================================

DROP VIEW IF EXISTS assets_warranty_expiring CASCADE;

CREATE OR REPLACE VIEW assets_warranty_expiring
WITH (security_invoker=true) AS
SELECT
    a.id,
    a.asset_code,
    a.asset_name,
    a.category,
    a.warranty_expiry,
    a.assigned_to,
    a.department,
    a.asset_owner,
    a.asset_owner_email,
    a.asset_custodian_email,
    a.notification_recipients,
    a.notify_before_warranty_expiry_days,
    EXTRACT(DAY FROM (a.warranty_expiry - CURRENT_DATE)) as days_until_warranty_expiry
FROM basic_assets a
WHERE
    a.warranty_expiry IS NOT NULL
    AND a.warranty_notification_enabled = true
    AND a.warranty_expiry > CURRENT_DATE
    AND a.warranty_expiry <= CURRENT_DATE + (a.notify_before_warranty_expiry_days || ' days')::INTERVAL
ORDER BY a.warranty_expiry ASC;

COMMENT ON VIEW assets_warranty_expiring IS 'Assets with warranty expiring soon with SECURITY INVOKER for proper RLS enforcement';


-- ============================================================================
-- 5. FIX: ai_providers_config
-- ============================================================================

DROP VIEW IF EXISTS ai_providers_config CASCADE;

CREATE OR REPLACE VIEW ai_providers_config
WITH (security_invoker=true) AS
SELECT
  SPLIT_PART(key, '.', 3) AS provider_id,
  SPLIT_PART(key, '.', 4) AS setting,
  value,
  data_type,
  is_active
FROM app_config
WHERE key LIKE 'ai.providers.%.%'
  AND is_active = true
ORDER BY provider_id, setting;

COMMENT ON VIEW ai_providers_config IS 'AI provider configurations with SECURITY INVOKER for proper RLS enforcement';

-- Grant permissions
GRANT SELECT ON ai_providers_config TO authenticated;
GRANT SELECT ON ai_providers_config TO anon;


-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Security DEFINER issues fixed for all views';
  RAISE NOTICE '   All views now use SECURITY INVOKER to enforce RLS policies';
  RAISE NOTICE '   of the querying user, not the view creator';
END $$;
