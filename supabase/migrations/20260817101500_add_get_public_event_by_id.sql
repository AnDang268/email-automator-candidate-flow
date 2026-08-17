-- Migration: Add get_public_event_by_id RPC
-- This allows fetching a single public calendar event safely using a share token.

CREATE OR REPLACE FUNCTION public.get_public_event_by_id(
  p_token TEXT,
  p_event_id UUID
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  start_date DATE,
  start_time TIME,
  end_date DATE,
  end_time TIME,
  all_day BOOLEAN,
  location TEXT,
  event_type VARCHAR(50),
  meeting_link TEXT,
  organizer_name TEXT,
  organizer_email TEXT,
  attendees JSONB,
  status VARCHAR(20)
)
LANGUAGE plpgsql
SECURITY DEFINER -- Bypass RLS so public guests can check single events safely
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_visibility VARCHAR(20);
BEGIN
  -- Validate sharing token
  SELECT user_id, visibility INTO v_user_id, v_visibility
  FROM public.public_calendar_links
  WHERE token = p_token AND is_active = true;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Return event if it belongs to the calendar owner
  RETURN QUERY
  SELECT 
    e.id,
    CASE WHEN v_visibility = 'free_busy' THEN 'Bận' ELSE e.title END as title,
    CASE WHEN v_visibility = 'free_busy' THEN NULL ELSE e.description END as description,
    e.start_date,
    e.start_time,
    e.end_date,
    e.end_time,
    e.all_day,
    CASE WHEN v_visibility = 'free_busy' THEN NULL ELSE e.location END as location,
    CASE WHEN v_visibility = 'free_busy' THEN 'busy' ELSE e.event_type END as event_type,
    CASE WHEN v_visibility = 'free_busy' THEN NULL ELSE e.meeting_link END as meeting_link,
    CASE WHEN v_visibility = 'free_busy' THEN NULL ELSE e.organizer_name END as organizer_name,
    CASE WHEN v_visibility = 'free_busy' THEN NULL ELSE e.organizer_email END as organizer_email,
    CASE WHEN v_visibility = 'free_busy' THEN NULL ELSE e.attendees END as attendees,
    CASE WHEN v_visibility = 'free_busy' THEN 'busy' ELSE e.status END as status
  FROM public.calendar_events e
  WHERE e.id = p_event_id
    AND e.created_by = v_user_id
    AND e.status != 'cancelled';
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_event_by_id TO anon, authenticated;
