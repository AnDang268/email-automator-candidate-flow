-- ===========================================================================
-- 🔧 CREATE SCHEDULED EMAIL WORKER (SERVER-SIDE)
-- ===========================================================================
-- This migration creates RPC functions for server-side email worker
-- Works with existing notification_queue table structure
-- ===========================================================================

-- ===========================================================================
-- Function 1: Get due scheduled emails
-- ===========================================================================
CREATE OR REPLACE FUNCTION get_due_scheduled_emails(
    p_batch_size INTEGER DEFAULT 10
)
RETURNS TABLE(
    id UUID,
    entity_type VARCHAR,
    entity_id UUID,
    email_template_id UUID,
    scheduled_send_time TIMESTAMP WITH TIME ZONE,
    priority INTEGER,
    recipients TEXT[],
    subject TEXT,
    body_html TEXT,
    body_text TEXT,
    attachments TEXT[],
    retry_count INTEGER,
    status VARCHAR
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
        nq.entity_type,
        nq.entity_id,
        nq.email_template_id,
        nq.scheduled_send_time,
        nq.priority,
        nq.recipients,
        nq.subject,
        nq.body_html,
        nq.body_text,
        nq.attachments,
        nq.retry_count,
        nq.status
    FROM notification_queue nq
    WHERE nq.status = 'PENDING'
    AND nq.scheduled_send_time <= NOW()
    -- FIX: Handle NULL retry_count (the bug we fixed!)
    AND (nq.retry_count IS NULL OR nq.retry_count < v_max_retries)
    ORDER BY
        nq.priority ASC,  -- Lower number = higher priority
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
    v_current_retry_count INTEGER;
    v_max_retries INTEGER;
    v_new_status VARCHAR;
BEGIN
    -- Get current retry count and max retries
    SELECT
        COALESCE(retry_count, 0),
        COALESCE(max_retries, 3)
    INTO v_current_retry_count, v_max_retries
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
-- Verification Queries
-- ===========================================================================

-- Check for due emails
SELECT
    COUNT(*) as due_emails_count,
    MIN(scheduled_send_time) as oldest_scheduled,
    MAX(scheduled_send_time) as newest_scheduled
FROM notification_queue
WHERE status = 'PENDING'
AND scheduled_send_time <= NOW()
AND (retry_count IS NULL OR retry_count < COALESCE(max_retries, 3));

-- Test get_due_scheduled_emails function
SELECT * FROM get_due_scheduled_emails(5);
