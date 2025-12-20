-- =============================================================================
-- Migration: Create broadcast_calendar_event RPC (Optimized)
-- Purpose: Efficiently send notifications to many users/employees for calendar events
-- Performance: Uses INSERT INTO ... SELECT for bulk operations instead of loops
-- =============================================================================

CREATE OR REPLACE FUNCTION public.broadcast_calendar_event(
    p_event_id UUID,
    p_title TEXT,
    p_description TEXT,
    p_start_time TIMESTAMP WITH TIME ZONE,
    p_start_date DATE,
    p_creator_id UUID,
    p_notification_type TEXT, -- 'ALL', 'CUSTOM', 'DEPARTMENT'
    p_target_recipients TEXT[], -- Array of emails for CUSTOM
    p_target_departments TEXT[] -- Array of departments for DEPARTMENT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_body_html TEXT;
    v_start_display TEXT;
    v_inserted_count INTEGER := 0;
BEGIN
    -- Format date for email body
    IF p_start_time IS NOT NULL THEN
        v_start_display := to_char(p_start_time AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY');
    ELSE
        v_start_display := to_char(p_start_date, 'DD/MM/YYYY');
    END IF;

    -- Simple HTML body
    v_body_html := '<h2>Mời tham gia sự kiện: ' || p_title || '</h2>' ||
                   '<p><strong>Thời gian:</strong> ' || v_start_display || '</p>' ||
                   '<p><strong>Mô tả:</strong> ' || COALESCE(p_description, 'Không có mô tả') || '</p>';

    -- 1. Handle ALL EMPLOYEES
    IF p_notification_type = 'ALL' THEN
        -- Bulk Insert into notification_queue
        WITH target_users AS (
            SELECT email, full_name, id, user_id 
            FROM employees 
            WHERE employment_status = 'ACTIVE' AND email IS NOT NULL
        ),
        inserted_emails AS (
            INSERT INTO notification_queue (
                entity_type, entity_id, priority, subject, body_html, 
                recipient_email, recipient_name, scheduled_send_time, status, created_by
            )
            SELECT 
                'calendar_event', p_event_id, 1, 'Mời tham gia sự kiện: ' || p_title, v_body_html,
                email, full_name, NOW(), 'PENDING', p_creator_id
            FROM target_users
            RETURNING id
        )
        SELECT COUNT(*) INTO v_inserted_count FROM inserted_emails;

        -- Bulk Insert into wiki_notifications (In-App)
        INSERT INTO wiki_notifications (
            user_id, type, title, content, link, created_by
        )
        SELECT 
            user_id, 'calendar_event', 'Sự kiện mới: ' || p_title, 
            'Bạn được mời tham gia sự kiện ' || p_title || ' vào lúc ' || v_start_display, '/calendar', p_creator_id
        FROM employees
        WHERE employment_status = 'ACTIVE' AND user_id IS NOT NULL;

    -- 2. Handle CUSTOM RECIPIENTS (List of Emails)
    ELSIF p_notification_type = 'CUSTOM' THEN
        IF p_target_recipients IS NOT NULL THEN
            WITH recipients_unnest AS (
                SELECT unnest(p_target_recipients) as email
            ),
            inserted_custom AS (
                INSERT INTO notification_queue (
                    entity_type, entity_id, priority, subject, body_html, 
                    recipient_email, recipient_name, scheduled_send_time, status, created_by
                )
                SELECT 
                    'calendar_event', p_event_id, 1, 'Mời tham gia sự kiện (Riêng): ' || p_title, v_body_html,
                    email, 'Nhân viên', NOW(), 'PENDING', p_creator_id
                FROM recipients_unnest
                RETURNING id
            )
            SELECT COUNT(*) INTO v_inserted_count FROM inserted_custom;
        END IF;
    
    -- 3. Handle DEPARTMENTS
    ELSIF p_notification_type = 'DEPARTMENT' THEN
         IF p_target_departments IS NOT NULL THEN
            -- Bulk Insert Emails
             WITH target_dept_users AS (
                SELECT email, full_name, user_id 
                FROM employees 
                WHERE employment_status = 'ACTIVE' 
                AND email IS NOT NULL
                AND department = ANY(p_target_departments)
            ),
            inserted_dept AS (
                INSERT INTO notification_queue (
                    entity_type, entity_id, priority, subject, body_html, 
                    recipient_email, recipient_name, scheduled_send_time, status, created_by
                )
                SELECT 
                    'calendar_event', p_event_id, 1, 'Mời tham gia sự kiện (Phòng ban): ' || p_title, v_body_html,
                    email, full_name, NOW(), 'PENDING', p_creator_id
                FROM target_dept_users
                RETURNING id
            )
            SELECT COUNT(*) INTO v_inserted_count FROM inserted_dept;

            -- Bulk Insert In-App
            INSERT INTO wiki_notifications (
                user_id, type, title, content, link, created_by
            )
             SELECT 
                user_id, 'calendar_event', 'Sự kiện phòng ban: ' || p_title, 
                'Bạn được mời tham gia sự kiện ' || p_title || ' vào lúc ' || v_start_display, '/calendar', p_creator_id
            FROM employees
            WHERE employment_status = 'ACTIVE' 
            AND user_id IS NOT NULL
            AND department = ANY(p_target_departments);
         END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'count', v_inserted_count,
        'message', 'Sent ' || v_inserted_count || ' notifications'
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM
    );
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.broadcast_calendar_event TO authenticated;
GRANT EXECUTE ON FUNCTION public.broadcast_calendar_event TO service_role;

COMMENT ON FUNCTION public.broadcast_calendar_event IS 'Broadcast calendar event notifications to multiple users/employees efficiently using Bulk Inserts';
