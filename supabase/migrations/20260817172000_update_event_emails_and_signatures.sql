-- Migration: Update OTP signatures and embed public event links in emails
-- Date: 2026-08-17

-- 1. Update request_event_otp to change "Kiên Thành Tín HR" to "Kiên Thành Tín"
CREATE OR REPLACE FUNCTION public.request_event_otp(p_event_id uuid, p_email text)
RETURNS jsonb AS $$
DECLARE
  v_event_exists boolean;
  v_email_associated boolean;
  v_otp text;
  v_subject text;
  v_body text;
  v_creator_id uuid;
BEGIN
  -- Check if the event exists
  SELECT EXISTS(SELECT 1 FROM public.calendar_events WHERE id = p_event_id) INTO v_event_exists;
  IF NOT v_event_exists THEN
    RETURN jsonb_build_object('success', false, 'message', 'Lịch hẹn không tồn tại');
  END IF;

  -- Check if the email is associated with the event
  SELECT EXISTS(
    SELECT 1 FROM public.calendar_events
    WHERE id = p_event_id AND (
      organizer_email = p_email
      OR EXISTS (
        SELECT 1 FROM jsonb_array_elements(attendees) AS att
        WHERE att->>'email' = p_email
      )
    )
  ) INTO v_email_associated;

  IF NOT v_email_associated THEN
    RETURN jsonb_build_object('success', false, 'message', 'Email không đúng hoặc không có trong danh sách tham gia lịch hẹn này');
  END IF;

  -- Get calendar owner id
  SELECT organizer_id INTO v_creator_id FROM public.calendar_events WHERE id = p_event_id;

  -- Generate random 6-digit OTP code
  v_otp := lpad(floor(random() * 1000000)::text, 6, '0');

  -- Save/Upsert OTP
  DELETE FROM public.event_otps WHERE event_id = p_event_id AND email = p_email;
  INSERT INTO public.event_otps (event_id, email, otp_code, expires_at)
  VALUES (p_event_id, p_email, v_otp, now() + interval '15 minutes');

  -- Queue notification email with signature as "Kiên Thành Tín"
  v_subject := 'Mã OTP xác thực lịch hẹn của bạn';
  v_body := 'Chào bạn,<br/><br/>Hệ thống đã nhận được yêu cầu Sửa/Xóa lịch hẹn của bạn.<br/>Mã OTP xác thực của bạn là: <strong style="font-size: 20px; color: #1e40af;">' || v_otp || '</strong><br/><br/>Mã này có hiệu lực trong vòng 15 phút. Nếu không phải bạn thực hiện yêu cầu này, vui lòng bỏ qua email.<br/><br/>Trân trọng,<br/>Kiên Thành Tín';

  INSERT INTO public.notification_queue (
    notification_type,
    entity_type,
    entity_id,
    scheduled_send_time,
    priority,
    recipients,
    recipient_email,
    recipient_name,
    subject,
    body_html,
    body_text,
    status
  ) VALUES (
    'SCHEDULED_CANDIDATE_EMAIL',
    'calendar_event',
    p_event_id,
    now(),
    1,
    ARRAY[p_email],
    p_email,
    p_email,
    v_subject,
    v_body,
    regexp_replace(v_body, '<[^>]*>', '', 'g'),
    'PENDING'
  );

  RETURN jsonb_build_object('success', true, 'message', 'Mã OTP đã được gửi tới email ' || p_email);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.request_event_otp TO anon, authenticated;


-- 2. Update broadcast_calendar_event to embed public event links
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
    v_event RECORD;
    v_creator_email TEXT;
    v_body_html TEXT;
    v_start_display TEXT;
    v_inserted_count INTEGER := 0;
    v_attendees_text TEXT := '';
    v_calendar_token TEXT;
BEGIN
    -- Query the calendar event details directly from the database for full info
    SELECT * INTO v_event FROM public.calendar_events WHERE id = p_event_id;
    
    IF NOT FOUND THEN
        -- Fallback values if event doesn't exist
        IF p_start_time IS NOT NULL THEN
            v_start_display := to_char(p_start_time AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY');
        ELSE
            v_start_display := to_char(p_start_date, 'DD/MM/YYYY');
        END IF;
        
        v_body_html := '<h2>Mời tham gia sự kiện: ' || p_title || '</h2>' ||
                       '<p><strong>Thời gian:</strong> ' || v_start_display || '</p>' ||
                       '<p><strong>Mô tả:</strong> ' || COALESCE(p_description, 'Không có mô tả') || '</p>';
    ELSE
        -- Format dates
        IF v_event.start_time IS NOT NULL THEN
            v_start_display := to_char((v_event.start_date || ' ' || v_event.start_time)::timestamp, 'HH24:MI DD/MM/YYYY');
        ELSE
            v_start_display := to_char(v_event.start_date, 'DD/MM/YYYY');
        END IF;

        -- Query calendar token for the public link
        SELECT token INTO v_calendar_token
        FROM public.public_calendar_links
        WHERE user_id = COALESCE(v_event.organizer_id, p_creator_id) AND is_active = true
        LIMIT 1;

        -- Construct rich HTML body
        v_body_html := '<html><head><style>' ||
                       'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.5; margin: 0; padding: 20px; }' ||
                       '.container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }' ||
                       'h2 { color: #0f172a; margin-top: 0; font-size: 20px; font-weight: 700; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }' ||
                       '.info-table { width: 100%; border-collapse: collapse; margin: 16px 0; }' ||
                       '.info-table td { padding: 8px 0; vertical-align: top; }' ||
                       '.info-label { font-weight: 600; color: #64748b; width: 140px; }' ||
                       '.info-value { color: #334155; }' ||
                       '.description-box { background-color: #f8fafc; border-left: 4px solid #3b82f6; border-radius: 4px; padding: 14px 18px; margin-top: 20px; color: #0f172a; line-height: 1.6; }' ||
                       '</style></head><body>' ||
                       '<div class="container">' ||
                       '<h2>📅 Mời tham gia sự kiện: ' || v_event.title || '</h2>' ||
                       '<table class="info-table">' ||
                       '<tr><td class="info-label">Sự kiện:</td><td class="info-value"><strong>' || v_event.title || '</strong></td></tr>' ||
                       '<tr><td class="info-label">Thời gian:</td><td class="info-value">' || v_start_display || '</td></tr>';
                       
        IF v_event.location IS NOT NULL AND v_event.location <> '' THEN
            v_body_html := v_body_html || '<tr><td class="info-label">Địa điểm:</td><td class="info-value">📍 ' || v_event.location || '</td></tr>';
        END IF;

        IF v_event.meeting_link IS NOT NULL AND v_event.meeting_link <> '' THEN
            v_body_html := v_body_html || '<tr><td class="info-label">Liên kết cuộc họp:</td><td class="info-value">📹 <a href="' || v_event.meeting_link || '" target="_blank">' || v_event.meeting_link || '</a></td></tr>';
        END IF;

        -- Embed public event link if calendar token is found
        IF v_calendar_token IS NOT NULL THEN
            v_body_html := v_body_html || '<tr><td class="info-label">Đường dẫn sự kiện:</td><td class="info-value">🔗 <a href="https://portal.kienthanhtin.com/public/calendar/' || v_calendar_token || '?event_id=' || p_event_id || '" target="_blank">Xem chi tiết và cập nhật sự kiện</a></td></tr>';
        END IF;

        -- Query event attendees and format them as string (resolving names where possible)
        IF v_event.attendees IS NOT NULL AND jsonb_array_length(v_event.attendees) > 0 THEN
            SELECT string_agg(
                COALESCE(
                    e.full_name, 
                    NULLIF(t.name, ''), 
                    NULLIF(t.email, '')
                ), 
                ', '
            ) INTO v_attendees_text
            FROM (
                SELECT 
                    COALESCE(value->>'email', '') as email, 
                    COALESCE(value->>'name', '') as name
                FROM jsonb_array_elements(v_event.attendees)
            ) t
            LEFT JOIN public.employees e ON e.email = t.email AND t.email <> '';
            
            IF v_attendees_text IS NOT NULL AND v_attendees_text <> '' THEN
                v_body_html := v_body_html || '<tr><td class="info-label">Người tham gia:</td><td class="info-value">👥 ' || v_attendees_text || '</td></tr>';
            END IF;
        END IF;

        v_body_html := v_body_html || '</table>';

        IF v_event.description IS NOT NULL AND v_event.description <> '' THEN
            v_body_html := v_body_html || '<div class="description-box">' || v_event.description || '</div>';
        END IF;

        v_body_html := v_body_html || '</div></body></html>';
    END IF;

    -- Get creator employee email to set as sender_email if possible
    SELECT email INTO v_creator_email 
    FROM public.employees 
    WHERE user_id = p_creator_id OR id = p_creator_id 
    LIMIT 1;

    -- If creator email is still null, set a fallback email
    IF v_creator_email IS NULL THEN
        v_creator_email := 'it@kienthanhtin.com';
    END IF;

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
                recipient_email, recipient_name, scheduled_send_time, status, created_by, sender_email
            )
            SELECT 
                'calendar_event', p_event_id, 1, 'Mời tham gia sự kiện: ' || p_title, v_body_html,
                email, full_name, NOW(), 'PENDING', p_creator_id, v_creator_email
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
                    recipient_email, recipient_name, scheduled_send_time, status, created_by, sender_email
                )
                SELECT 
                    'calendar_event', p_event_id, 1, 'Mời tham gia sự kiện: ' || p_title, v_body_html,
                    email, 'Nhân viên', NOW(), 'PENDING', p_creator_id, v_creator_email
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
                    recipient_email, recipient_name, scheduled_send_time, status, created_by, sender_email
                )
                SELECT 
                    'calendar_event', p_event_id, 1, 'Mời tham gia sự kiện (Phòng ban): ' || p_title, v_body_html,
                    email, full_name, NOW(), 'PENDING', p_creator_id, v_creator_email
                FROM target_dept_users
                RETURNING id
            )
            SELECT COUNT(*) INTO v_inserted_count FROM inserted_dept;
         END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'count', v_inserted_count,
        'message', 'Sent ' || v_inserted_count || ' notifications'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.broadcast_calendar_event TO authenticated;
GRANT EXECUTE ON FUNCTION public.broadcast_calendar_event TO service_role;
