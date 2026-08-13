-- Migration: Fix get_due_scheduled_emails to support single-recipient emails (recipient_email)
-- Date: 2026-08-13
-- Author: Antigravity

CREATE OR REPLACE FUNCTION public.get_due_scheduled_emails(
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
        COALESCE(nq.recipients, ARRAY[nq.recipient_email]) as recipients, -- Fix: return recipient_email as single-item array if recipients array is NULL
        nq.subject,
        nq.body_html,
        nq.body_text,
        nq.attachments,
        nq.retry_count,
        nq.status
    FROM notification_queue nq
    WHERE nq.status = 'PENDING'
    AND nq.scheduled_send_time <= NOW()
    AND (nq.retry_count IS NULL OR nq.retry_count < v_max_retries)
    ORDER BY
        nq.priority ASC,  -- Lower number = higher priority
        nq.scheduled_send_time ASC
    LIMIT p_batch_size;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_due_scheduled_emails(INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_due_scheduled_emails(INTEGER) TO authenticated;

COMMENT ON FUNCTION public.get_due_scheduled_emails IS
'Get scheduled emails that are due to be sent. Coalesces recipients array with single recipient_email to support single-recipient items.';
