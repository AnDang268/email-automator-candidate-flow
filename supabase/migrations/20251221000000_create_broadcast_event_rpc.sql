-- =============================================================================
-- Migration: Create broadcast_calendar_event RPC
-- Purpose: Efficiently send notifications to many users/employees for calendar events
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
    v_recipient RECORD;
    v_template_code TEXT := 'EVENT_INVITATION'; -- Ensure this template exists or use a generic one
    v_count INTEGER := 0;
    v_body_html TEXT;
    v_formatted_date TEXT;
    v_start_display TEXT;
BEGIN
    -- Format date for email body
    IF p_start_time IS NOT NULL THEN
        v_start_display := to_char(p_start_time AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY');
    ELSE
        v_start_display := to_char(p_start_date, 'DD/MM/YYYY');
    END IF;

    -- Simple HTML body (in improved version, we should use a real template engine or stored template)
    v_body_html := '<h2>Mời tham gia sự kiện: ' || p_title || '</h2>' ||
                   '<p><strong>Thời gian:</strong> ' || v_start_display || '</p>' ||
                   '<p><strong>Mô tả:</strong> ' || COALESCE(p_description, 'Không có mô tả') || '</p>';

    -- 1. Handle ALL EMPLOYEES
    IF p_notification_type = 'ALL' THEN
        FOR v_recipient IN (
            SELECT email, full_name, id, user_id FROM employees 
            WHERE employment_status = 'ACTIVE' AND email IS NOT NULL
        ) LOOP
            -- Insert into notification_queue
            INSERT INTO notification_queue (
                entity_type,
                entity_id,
                priority,
                subject,
                body_html,
                recipient_email,
                recipient_name,
                scheduled_send_time,
                status,
                created_by
            ) VALUES (
                'calendar_event',
                p_event_id,
                1, -- High priority
                'Mời tham gia sự kiện: ' || p_title,
                v_body_html,
                v_recipient.email,
                v_recipient.full_name,
                NOW(),
                'PENDING',
                p_creator_id
            );
            
            -- Insert into wiki_notifications (In-App) if they have a user_id
            IF v_recipient.user_id IS NOT NULL THEN
                 INSERT INTO wiki_notifications (
                    user_id,
                    type,
                    title,
                    content,
                    link,
                    created_by
                 ) VALUES (
                    v_recipient.user_id,
                    'calendar_event',
                    'Sự kiện mới: ' || p_title,
                    'Bạn được mời tham gia sự kiện ' || p_title || ' vào lúc ' || v_start_display,
                    '/calendar',
                    p_creator_id
                 );
            END IF;

            v_count := v_count + 1;
        END LOOP;

    -- 2. Handle CUSTOM RECIPIENTS (List of Emails)
    ELSIF p_notification_type = 'CUSTOM' THEN
        IF p_target_recipients IS NOT NULL THEN
            FOREACH v_recipient IN ARRAY p_target_recipients
            LOOP
                -- Try to find employee details if possible for nicer name
                -- (This is optional, could just send to email)
                
                INSERT INTO notification_queue (
                    entity_type,
                    entity_id,
                    priority,
                    subject,
                    body_html,
                    recipient_email,
                    recipient_name, -- Can be null or generic
                    scheduled_send_time,
                    status,
                    created_by
                ) VALUES (
                    'calendar_event',
                    p_event_id,
                    1,
                    'Mời tham gia sự kiện (Riêng): ' || p_title,
                    v_body_html,
                    v_recipient, -- The email string
                    'Nhân viên',
                    NOW(),
                    'PENDING',
                    p_creator_id
                );
                v_count := v_count + 1;
            END LOOP;
        END IF;
    
    -- 3. Handle DEPARTMENTS
    ELSIF p_notification_type = 'DEPARTMENT' THEN
         IF p_target_departments IS NOT NULL THEN
            FOR v_recipient IN (
                SELECT email, full_name, user_id FROM employees 
                WHERE employment_status = 'ACTIVE' 
                AND email IS NOT NULL
                AND department = ANY(p_target_departments)
            ) LOOP
                INSERT INTO notification_queue (
                    entity_type,
                    entity_id,
                    priority,
                    subject,
                    body_html,
                    recipient_email,
                    recipient_name,
                    scheduled_send_time,
                    status,
                    created_by
                ) VALUES (
                    'calendar_event',
                    p_event_id,
                    1,
                    'Mời tham gia sự kiện (Phòng ban): ' || p_title,
                    v_body_html,
                    v_recipient.email,
                    v_recipient.full_name,
                    NOW(),
                    'PENDING',
                    p_creator_id
                );

                 -- In-App
                IF v_recipient.user_id IS NOT NULL THEN
                     INSERT INTO wiki_notifications (
                        user_id,
                        type,
                        title,
                        content,
                        link,
                        created_by
                     ) VALUES (
                        v_recipient.user_id,
                        'calendar_event',
                        'Sự kiện phòng ban: ' || p_title,
                        'Bạn được mời tham gia sự kiện ' || p_title || ' vào lúc ' || v_start_display,
                        '/calendar',
                        p_creator_id
                     );
                END IF;

                v_count := v_count + 1;
            END LOOP;
         END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'count', v_count,
        'message', 'Sent ' || v_count || ' notifications'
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

COMMENT ON FUNCTION public.broadcast_calendar_event IS 'Broadcast calendar event notifications to multiple users/employees efficiently';
