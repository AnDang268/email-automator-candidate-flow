-- Restrict candidate CV storage to active HR administrators and staff.
DROP POLICY IF EXISTS "Allow authenticated users to read candidate files"
  ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload candidate files"
  ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update candidate files"
  ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete candidate files"
  ON storage.objects;

CREATE POLICY "HR can read candidate files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'candidate-files'
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.is_active IS DISTINCT FROM false
        AND (
          p.role IN ('admin', 'super_admin', 'hr_admin', 'hr_staff')
          OR p.role_code IN ('super_admin', 'hr_admin', 'hr_staff')
        )
    )
  );

CREATE POLICY "HR can upload candidate files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'candidate-files'
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.is_active IS DISTINCT FROM false
        AND (
          p.role IN ('admin', 'super_admin', 'hr_admin', 'hr_staff')
          OR p.role_code IN ('super_admin', 'hr_admin', 'hr_staff')
        )
    )
  );

CREATE POLICY "HR can update candidate files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'candidate-files'
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.is_active IS DISTINCT FROM false
        AND (
          p.role IN ('admin', 'super_admin', 'hr_admin', 'hr_staff')
          OR p.role_code IN ('super_admin', 'hr_admin', 'hr_staff')
        )
    )
  )
  WITH CHECK (
    bucket_id = 'candidate-files'
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.is_active IS DISTINCT FROM false
        AND (
          p.role IN ('admin', 'super_admin', 'hr_admin', 'hr_staff')
          OR p.role_code IN ('super_admin', 'hr_admin', 'hr_staff')
        )
    )
  );

CREATE POLICY "HR can delete candidate files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'candidate-files'
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.is_active IS DISTINCT FROM false
        AND (
          p.role IN ('admin', 'hr_admin', 'hr_staff')
          OR p.role_code IN ('super_admin', 'hr_admin', 'hr_staff')
        )
    )
  );

-- Route public booking through an HTML-escaping wrapper so caller-provided
-- descriptions cannot inject markup into stored events or notification emails.
ALTER FUNCTION public.create_public_booking_event(
  TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT, JSONB,
  BOOLEAN, UUID
) RENAME TO create_public_booking_event_legacy;

REVOKE ALL ON FUNCTION public.create_public_booking_event_legacy(
  TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT, JSONB,
  BOOLEAN, UUID
) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.create_public_booking_event(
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
  v_description TEXT := p_description;
BEGIN
  IF p_token IS NULL
    OR p_token !~ '^[A-Za-z0-9._~-]+$'
    OR p_title IS NULL
    OR p_title ~ '[<>]'
    OR p_attendee_name IS NULL
    OR p_attendee_name ~ '[<>]'
    OR COALESCE(p_location, '') ~ '[<>]'
    OR p_attendee_email IS NULL
    OR p_attendee_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid booking details.');
  END IF;

  IF p_additional_attendees IS NOT NULL THEN
    IF jsonb_typeof(p_additional_attendees) <> 'array' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Invalid attendee list.');
    END IF;
    IF jsonb_array_length(p_additional_attendees) > 20 THEN
      RETURN jsonb_build_object('success', false, 'error', 'Too many attendees.');
    END IF;
    IF EXISTS (
      SELECT 1
      FROM jsonb_array_elements(p_additional_attendees) AS attendee(item)
      WHERE jsonb_typeof(item) <> 'object'
        OR COALESCE(item->>'name', '') ~ '[<>]'
        OR COALESCE(item->>'email', '') !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    ) THEN
      RETURN jsonb_build_object('success', false, 'error', 'Invalid attendee details.');
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.public_calendar_links l
    JOIN public.profiles p ON p.id = l.user_id
    WHERE l.token = p_token
      AND l.is_active = true
      AND (
        COALESCE(p.full_name, '') ~ '[<>]'
        OR COALESCE(p.email, '') !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
      )
  ) OR (
    p_meeting_room_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.meeting_rooms r
      WHERE r.id = p_meeting_room_id
        AND (COALESCE(r.name, '') ~ '[<>]' OR COALESCE(r.location, '') ~ '[<>]')
    )
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid booking details.');
  END IF;

  IF v_description IS NOT NULL THEN
    v_description := replace(v_description, '&', '&amp;');
    v_description := replace(v_description, '<', '&lt;');
    v_description := replace(v_description, '>', '&gt;');
    v_description := replace(v_description, '"', '&quot;');
    v_description := replace(v_description, '''', '&#39;');
  END IF;

  RETURN public.create_public_booking_event_legacy(
    p_token,
    p_title,
    v_description,
    p_start_date,
    p_start_time,
    p_end_date,
    p_end_time,
    p_attendee_name,
    p_attendee_email,
    p_location,
    p_event_type,
    p_additional_attendees,
    p_send_email,
    p_meeting_room_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_public_booking_event(
  TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT, JSONB,
  BOOLEAN, UUID
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_public_booking_event(
  TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT, TEXT, JSONB,
  BOOLEAN, UUID
) TO anon, authenticated;

-- Rollback: restore grants on create_public_booking_event_legacy, drop the
-- wrapper, and rename the legacy function back to create_public_booking_event.
