-- Migration: Enable select permissions for anon on calendar_event_types and add meeting_room support to public booking
-- Date: 2026-08-19

-- 1. Grant select on calendar_event_types to anon (for public feed/booking select)
GRANT SELECT ON public.calendar_event_types TO anon;

DROP POLICY IF EXISTS calendar_event_types_select_anon_policy ON public.calendar_event_types;
CREATE POLICY calendar_event_types_select_anon_policy ON public.calendar_event_types
  FOR SELECT TO anon USING (true);

-- 2. Drop previous versions of create_public_booking_event to prevent signature clashes
DROP FUNCTION IF EXISTS public.create_public_booking_event(TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.create_public_booking_event(TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.create_public_booking_event(TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT, JSONB);
DROP FUNCTION IF EXISTS public.create_public_booking_event(TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT, JSONB, BOOLEAN);
DROP FUNCTION IF EXISTS public.create_public_booking_event(TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT, JSONB, BOOLEAN, UUID);

CREATE OR REPLACE FUNCTION public.create_public_booking_event(
  p_token TEXT,
  p_title TEXT,
  p_description TEXT,
  p_start_date DATE,
  p_start_time TIME,
  p_end_date DATE,
  p_end_time TIME,
  p_attendee_name TEXT,
  p_attendee_email TEXT,
  p_location TEXT DEFAULT 'Trực tuyến',
  p_event_type TEXT DEFAULT 'meeting',
  p_additional_attendees JSONB DEFAULT '[]'::jsonb,
  p_send_email BOOLEAN DEFAULT true,
  p_meeting_room_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_owner_name TEXT;
  v_owner_email TEXT;
  v_new_event_id UUID;
  v_attendees JSONB;
  v_body_html TEXT;
  v_organizer_body_html TEXT;
  v_start_display TEXT;
  v_attendees_text TEXT := '';
  v_room_name TEXT;
BEGIN
  -- Validate token and get owner info
  SELECT l.user_id, p.full_name, p.email 
  INTO v_user_id, v_owner_name, v_owner_email
  FROM public.public_calendar_links l
  JOIN public.profiles p ON p.id = l.user_id
  WHERE l.token = p_token AND l.is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Liên kết chia sẻ không tồn tại hoặc đã bị vô hiệu hóa.');
  END IF;

  -- If meeting room is selected, lookup details and override location
  IF p_meeting_room_id IS NOT NULL THEN
    SELECT name || COALESCE(' (' || location || ')', '') INTO v_room_name
    FROM public.meeting_rooms
    WHERE id = p_meeting_room_id;
    
    IF v_room_name IS NOT NULL THEN
      p_location := v_room_name;
    END IF;
  END IF;

  -- Build attendees JSONB: guest and organizer
  v_attendees := jsonb_build_array(
    jsonb_build_object('name', p_attendee_name, 'email', p_attendee_email, 'role', 'guest', 'status', 'accepted'),
    jsonb_build_object('name', v_owner_name, 'email', v_owner_email, 'role', 'organizer', 'status', 'accepted')
  );

  -- Add additional attendees if provided
  IF p_additional_attendees IS NOT NULL AND jsonb_array_length(p_additional_attendees) > 0 THEN
    v_attendees := v_attendees || p_additional_attendees;
  END IF;

  -- Insert event
  INSERT INTO public.calendar_events (
    title,
    description,
    event_type,
    start_date,
    start_time,
    end_date,
    end_time,
    location,
    meeting_room_id,
    attendees,
    status,
    organizer_id,
    organizer_name,
    organizer_email,
    created_by
  ) VALUES (
    p_title,
    p_description,
    p_event_type,
    p_start_date,
    p_start_time,
    p_end_date,
    p_end_time,
    p_location,
    p_meeting_room_id,
    v_attendees,
    'scheduled',
    v_user_id,
    v_owner_name,
    v_owner_email,
    v_user_id
  )
  RETURNING id INTO v_new_event_id;

  -- Queue notifications if requested
  IF p_send_email THEN
    -- Format date/time display
    v_start_display := to_char(p_start_date, 'DD/MM/YYYY') || ' ' || substring(p_start_time::text from 1 for 5);

    -- Get additional attendees names aggregate
    IF p_additional_attendees IS NOT NULL AND jsonb_array_length(p_additional_attendees) > 0 THEN
      SELECT string_agg(COALESCE(val->>'name', val->>'email'), ', ') INTO v_attendees_text
      FROM jsonb_array_elements(p_additional_attendees) AS val;
    END IF;

    -- 1. Construct beautiful HTML body for the Guest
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
                   '<h2>📅 Xác nhận lịch hẹn: ' || p_title || '</h2>' ||
                   '<p>Chào bạn, lịch hẹn của bạn với <strong>' || v_owner_name || '</strong> đã được đăng ký thành công trên hệ thống.</p>' ||
                   '<table class="info-table">' ||
                   '<tr><td class="info-label">Sự kiện:</td><td class="info-value"><strong>' || p_title || '</strong></td></tr>' ||
                   '<tr><td class="info-label">Thời gian:</td><td class="info-value">' || v_start_display || '</td></tr>' ||
                   '<tr><td class="info-label">Địa điểm:</td><td class="info-value">📍 ' || COALESCE(p_location, 'Trực tuyến') || '</td></tr>' ||
                   '<tr><td class="info-label">Người tổ chức:</td><td class="info-value">👤 ' || v_owner_name || ' (' || v_owner_email || ')</td></tr>' ||
                   '<tr><td class="info-label">Người đặt lịch:</td><td class="info-value">👥 ' || p_attendee_name || ' (' || p_attendee_email || ')</td></tr>';

    IF v_attendees_text IS NOT NULL AND v_attendees_text <> '' THEN
      v_body_html := v_body_html || '<tr><td class="info-label">Khách mời khác:</td><td class="info-value">👥 ' || v_attendees_text || '</td></tr>';
    END IF;

    -- Add public calendar sharing URL to the email
    v_body_html := v_body_html || '<tr><td class="info-label">Đường dẫn sự kiện:</td><td class="info-value">🔗 <a href="https://portal.kienthanhtin.com/public/calendar/' || p_token || '?event_id=' || v_new_event_id || '" target="_blank">Xem chi tiết và cập nhật lịch hẹn</a></td></tr>';
    v_body_html := v_body_html || '</table>';

    IF p_description IS NOT NULL AND p_description <> '' THEN
      v_body_html := v_body_html || '<div class="description-box">' || p_description || '</div>';
    END IF;

    v_body_html := v_body_html || '</div></body></html>';

    -- Insert notification for Guest
    INSERT INTO public.notification_queue (
      entity_type,
      entity_id,
      priority,
      subject,
      body_html,
      recipient_email,
      recipient_name,
      scheduled_send_time,
      status,
      created_by,
      sender_email
    ) VALUES (
      'calendar_event',
      v_new_event_id,
      1,
      'Xác nhận lịch hẹn: ' || p_title,
      v_body_html,
      p_attendee_email,
      p_attendee_name,
      NOW(),
      'PENDING',
      v_user_id,
      v_owner_email
    );

    -- 2. Construct beautiful HTML body for the Organizer (Calendar Owner)
    v_organizer_body_html := '<html><head><style>' ||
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
                             '<h2>📅 Thông báo: Có lịch hẹn mới từ trang Public</h2>' ||
                             '<p>Chào ' || v_owner_name || ', khách hàng <strong>' || p_attendee_name || '</strong> (' || p_attendee_email || ') đã đặt một lịch hẹn mới với bạn trên trang công khai.</p>' ||
                             '<table class="info-table">' ||
                             '<tr><td class="info-label">Sự kiện:</td><td class="info-value"><strong>' || p_title || '</strong></td></tr>' ||
                             '<tr><td class="info-label">Thời gian:</td><td class="info-value">' || v_start_display || '</td></tr>' ||
                             '<tr><td class="info-label">Địa điểm:</td><td class="info-value">📍 ' || COALESCE(p_location, 'Trực tuyến') || '</td></tr>' ||
                             '<tr><td class="info-label">Khách hàng:</td><td class="info-value">👥 ' || p_attendee_name || ' (' || p_attendee_email || ')</td></tr>';

    IF v_attendees_text IS NOT NULL AND v_attendees_text <> '' THEN
      v_organizer_body_html := v_organizer_body_html || '<tr><td class="info-label">Khách mời khác:</td><td class="info-value">👥 ' || v_attendees_text || '</td></tr>';
    END IF;

    -- Add public calendar sharing URL to the email
    v_organizer_body_html := v_organizer_body_html || '<tr><td class="info-label">Đường dẫn sự kiện:</td><td class="info-value">🔗 <a href="https://portal.kienthanhtin.com/public/calendar/' || p_token || '?event_id=' || v_new_event_id || '" target="_blank">Xem chi tiết và cập nhật lịch hẹn</a></td></tr>';
    v_organizer_body_html := v_organizer_body_html || '</table>';

    IF p_description IS NOT NULL AND p_description <> '' THEN
      v_organizer_body_html := v_organizer_body_html || '<div class="description-box">' || p_description || '</div>';
    END IF;

    v_organizer_body_html := v_organizer_body_html || '</div></body></html>';

    -- Insert notification for Organizer (Calendar Owner)
    INSERT INTO public.notification_queue (
      entity_type,
      entity_id,
      priority,
      subject,
      body_html,
      recipient_email,
      recipient_name,
      scheduled_send_time,
      status,
      created_by,
      sender_email
    ) VALUES (
      'calendar_event',
      v_new_event_id,
      1,
      '[Lịch hẹn mới] ' || p_title,
      v_organizer_body_html,
      v_owner_email,
      v_owner_name,
      NOW(),
      'PENDING',
      v_user_id,
      v_owner_email
    );

    -- 3. Queue notifications for Additional Attendees (Guests)
    IF p_additional_attendees IS NOT NULL AND jsonb_array_length(p_additional_attendees) > 0 THEN
      INSERT INTO public.notification_queue (
        entity_type,
        entity_id,
        priority,
        subject,
        body_html,
        recipient_email,
        recipient_name,
        scheduled_send_time,
        status,
        created_by,
        sender_email
      )
      SELECT 
        'calendar_event',
        v_new_event_id,
        1,
        'Mời tham gia lịch hẹn: ' || p_title,
        v_body_html,
        val->>'email',
        COALESCE(val->>'name', 'Khách mời'),
        NOW(),
        'PENDING',
        v_user_id,
        v_owner_email
      FROM jsonb_array_elements(p_additional_attendees) AS val;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true, 
    'event_id', v_new_event_id, 
    'message', 'Đặt lịch hẹn thành công!'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_public_booking_event TO anon, authenticated;
