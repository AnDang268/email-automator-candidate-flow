-- Migration: create_email_queue_status_view
-- Purpose: Create v_email_queue_status view for EmailQueueMonitor component
-- Date: 2025-11-13

-- Drop view if exists
DROP VIEW IF EXISTS public.v_email_queue_status;

-- Create view for email queue status monitoring
-- Using SECURITY INVOKER to enforce RLS policies of the querying user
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
COMMENT ON VIEW public.v_email_queue_status IS 'Email queue status monitoring view for EmailQueueMonitor component';
