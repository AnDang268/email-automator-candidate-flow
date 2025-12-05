-- ===========================================================================
-- 🔧 CREATE SCHEDULED EMAIL WORKER (SERVER-SIDE)
-- ===========================================================================
-- This migration creates:
-- 1. Helper function to get due scheduled emails
-- 2. Function to mark email as sent/failed
-- 3. pg_cron job setup (optional - can use external cron instead)
-- ===========================================================================

-- ===========================================================================
-- Function 1: Get due scheduled emails
-- ===========================================================================
CREATE OR REPLACE FUNCTION get_due_scheduled_emails(
    p_batch_size INTEGER DEFAULT 10
)
RETURNS TABLE(
    id UUID,
    user_id UUID,
    notification_type TEXT,
    subject TEXT,
    message TEXT,
    metadata JSONB,
    scheduled_send_time TIMESTAMP,
    retry_count INTEGER,
    status TEXT,
    priority INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_max_retries INTEGER := 3;
BEGIN
    RETURN QUERY
    SELECT
        nq.id,
        nq.user_id,
        nq.notification_type,
        nq.subject,
        nq.message,
        nq.metadata,
        nq.scheduled_send_time,
        nq.retry_count,
        nq.status,
        nq.priority
    FROM notification_queue nq
    WHERE nq.notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
    AND nq.status = 'PENDING'
    AND nq.scheduled_send_time <= NOW()
    -- FIX: Handle NULL retry_count (the bug we fixed!)
    AND (nq.retry_count IS NULL OR nq.retry_count < v_max_retries)
    ORDER BY
        nq.priority DESC,
        nq.scheduled_send_time ASC
    LIMIT p_batch_size;
END;
$$;

GRANT EXECUTE ON FUNCTION get_due_scheduled_emails(INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_due_scheduled_emails(INTEGER) TO authenticated;

COMMENT ON FUNCTION get_due_scheduled_emails IS
'Get scheduled emails that are due to be sent. Handles NULL retry_count bug fix.';

-- ===========================================================================
-- Function 2: Update email send status
-- ===========================================================================
CREATE OR REPLACE FUNCTION update_email_send_status(
    p_email_id UUID,
    p_success BOOLEAN,
    p_error_message TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_max_retries INTEGER := 3;
    v_current_retry_count INTEGER;
    v_new_status TEXT;
BEGIN
    -- Get current retry count
    SELECT COALESCE(retry_count, 0) INTO v_current_retry_count
    FROM notification_queue
    WHERE id = p_email_id;

    -- Determine new status
    IF p_success THEN
        v_new_status := 'SENT';
    ELSIF v_current_retry_count + 1 >= v_max_retries THEN
        v_new_status := 'FAILED';
    ELSE
        v_new_status := 'PENDING';
    END IF;

    -- Update the record
    UPDATE notification_queue
    SET
        status = v_new_status,
        sent_at = CASE WHEN p_success THEN NOW() ELSE sent_at END,
        retry_count = COALESCE(retry_count, 0) + 1,
        error_message = p_error_message,
        updated_at = NOW()
    WHERE id = p_email_id;

    RETURN jsonb_build_object(
        'success', true,
        'email_id', p_email_id,
        'new_status', v_new_status,
        'retry_count', v_current_retry_count + 1
    );

EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM
    );
END;
$$;

GRANT EXECUTE ON FUNCTION update_email_send_status(UUID, BOOLEAN, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION update_email_send_status(UUID, BOOLEAN, TEXT) TO authenticated;

COMMENT ON FUNCTION update_email_send_status IS
'Update email send status after sending attempt';

-- ===========================================================================
-- Optional: Setup pg_cron (if available)
-- ===========================================================================
-- Note: pg_cron requires superuser permissions and may not be available
-- on all Supabase plans. If not available, use external cron service instead.

DO $$
BEGIN
    -- Try to enable pg_cron extension
    CREATE EXTENSION IF NOT EXISTS pg_cron;

    -- Try to unschedule existing job
    PERFORM cron.unschedule('process-scheduled-emails-every-5-min');

    -- Note: The actual cron job will call the edge function, not the RPC directly
    -- This is because we need to send emails via SMTP which is better done in edge function

EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available or insufficient permissions. Use external cron service to call edge function instead.';
    RAISE NOTICE 'Edge Function URL: https://[project-ref].supabase.co/functions/v1/process-scheduled-emails';
    RAISE NOTICE 'Schedule: */5 * * * * (every 5 minutes)';
END $$;

-- ===========================================================================
-- Verification Queries
-- ===========================================================================

-- Check for due emails
SELECT
    COUNT(*) as due_emails_count,
    MIN(scheduled_send_time) as oldest_scheduled,
    MAX(scheduled_send_time) as newest_scheduled
FROM notification_queue
WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
AND status = 'PENDING'
AND scheduled_send_time <= NOW()
AND (retry_count IS NULL OR retry_count < 3);

-- Test get_due_scheduled_emails function
SELECT * FROM get_due_scheduled_emails(5);
