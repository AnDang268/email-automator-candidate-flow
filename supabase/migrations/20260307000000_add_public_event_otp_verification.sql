-- Migration: Add OTP verification system for modifying/deleting public events without login
-- Date: 2026-08-14

-- 1. Create event_otps table
CREATE TABLE IF NOT EXISTS public.event_otps (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid REFERENCES public.calendar_events(id) ON DELETE CASCADE,
  email text NOT NULL,
  otp_code text NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on event_otps
ALTER TABLE public.event_otps ENABLE ROW LEVEL SECURITY;

-- No direct public access policy for insert/update/delete (handled via SECURITY DEFINER functions)
DROP POLICY IF EXISTS "Allow select event_otps by calendar owners" ON public.event_otps;

-- 2. Function to request OTP for a public event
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
  -- 1. Check if the event exists
  SELECT EXISTS(SELECT 1 FROM public.calendar_events WHERE id = p_event_id) INTO v_event_exists;
  IF NOT v_event_exists THEN
    RETURN jsonb_build_object('success', false, 'message', 'Lịch hẹn không tồn tại');
  END IF;

  -- 2. Check if the email is associated with the event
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

  -- Get calendar owner id (for creator_id fallback)
  SELECT organizer_id INTO v_creator_id FROM public.calendar_events WHERE id = p_event_id;

  -- 3. Generate random 6-digit OTP code
  v_otp := lpad(floor(random() * 1000000)::text, 6, '0');

  -- 4. Save/Upsert OTP
  DELETE FROM public.event_otps WHERE event_id = p_event_id AND email = p_email;
  INSERT INTO public.event_otps (event_id, email, otp_code, expires_at)
  VALUES (p_event_id, p_email, v_otp, now() + interval '15 minutes');

  -- 5. Queue notification email in notification_queue
  v_subject := 'Mã OTP xác thực lịch hẹn của bạn';
  v_body := 'Chào bạn,<br/><br/>Hệ thống đã nhận được yêu cầu Sửa/Xóa lịch hẹn của bạn.<br/>Mã OTP xác thực của bạn là: <strong style="font-size: 20px; color: #1e40af;">' || v_otp || '</strong><br/><br/>Mã này có hiệu lực trong vòng 15 phút. Nếu không phải bạn thực hiện yêu cầu này, vui lòng bỏ qua email.<br/><br/>Trân trọng,<br/>Kiên Thành Tín HR';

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

-- 3. Function to verify event OTP
CREATE OR REPLACE FUNCTION public.verify_event_otp(p_event_id uuid, p_email text, p_otp text)
RETURNS jsonb AS $$
DECLARE
  v_valid boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM public.event_otps
    WHERE event_id = p_event_id
    AND email = p_email
    AND otp_code = p_otp
    AND expires_at > now()
  ) INTO v_valid;

  IF v_valid THEN
    RETURN jsonb_build_object('success', true, 'message', 'Xác thực OTP thành công');
  ELSE
    RETURN jsonb_build_object('success', false, 'message', 'Mã OTP không chính xác hoặc đã hết hạn');
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Function to update event via OTP authentication
CREATE OR REPLACE FUNCTION public.update_public_booking_event(
  p_event_id uuid,
  p_email text,
  p_otp text,
  p_title text,
  p_description text,
  p_start_date date,
  p_start_time time,
  p_end_date date,
  p_end_time time,
  p_location text
)
RETURNS jsonb AS $$
DECLARE
  v_verify_res jsonb;
BEGIN
  -- Verify OTP
  v_verify_res := public.verify_event_otp(p_event_id, p_email, p_otp);
  IF NOT (v_verify_res->>'success')::boolean THEN
    RETURN v_verify_res;
  END IF;

  -- Perform event update
  UPDATE public.calendar_events
  SET
    title = p_title,
    description = p_description,
    start_date = p_start_date,
    start_time = p_start_time,
    end_date = p_end_date,
    end_time = p_end_time,
    location = p_location,
    updated_at = now()
  WHERE id = p_event_id;

  -- Delete used OTP
  DELETE FROM public.event_otps WHERE event_id = p_event_id AND email = p_email;

  RETURN jsonb_build_object('success', true, 'message', 'Cập nhật lịch hẹn thành công');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Function to delete event via OTP authentication
CREATE OR REPLACE FUNCTION public.delete_public_booking_event(
  p_event_id uuid,
  p_email text,
  p_otp text
)
RETURNS jsonb AS $$
DECLARE
  v_verify_res jsonb;
BEGIN
  -- Verify OTP
  v_verify_res := public.verify_event_otp(p_event_id, p_email, p_otp);
  IF NOT (v_verify_res->>'success')::boolean THEN
    RETURN v_verify_res;
  END IF;

  -- Perform event deletion
  DELETE FROM public.calendar_events WHERE id = p_event_id;

  -- Delete used OTP
  DELETE FROM public.event_otps WHERE event_id = p_event_id AND email = p_email;

  RETURN jsonb_build_object('success', true, 'message', 'Xóa lịch hẹn thành công');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant executes
GRANT EXECUTE ON FUNCTION public.request_event_otp TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_event_otp TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_public_booking_event TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_public_booking_event TO anon, authenticated;
