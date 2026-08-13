import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const supabase = createClient(supabaseUrl, supabaseServiceRole);

async function deploySchema() {
  console.log("Updating database schema for public calendar sharing (adding get_public_calendar_info)...");

  const sql = `
    -- 1. Create table for public calendar links
    CREATE TABLE IF NOT EXISTS public.public_calendar_links (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      visibility VARCHAR(20) DEFAULT 'free_busy', -- free_busy or full_details
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id)
    );

    -- Enable RLS
    ALTER TABLE public.public_calendar_links ENABLE ROW LEVEL SECURITY;

    -- Drop existing policies if any
    DROP POLICY IF EXISTS "Allow public read active links" ON public.public_calendar_links;
    DROP POLICY IF EXISTS "Allow users to manage their own public links" ON public.public_calendar_links;

    -- Create select policies
    CREATE POLICY "Allow public read active links" 
      ON public.public_calendar_links FOR SELECT USING (is_active = true);

    CREATE POLICY "Allow users to manage their own public links" 
      ON public.public_calendar_links FOR ALL USING (auth.uid() = user_id);

    -- Grant permissions
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.public_calendar_links TO authenticated;
    GRANT SELECT ON public.public_calendar_links TO anon;

    -- Drop functions to allow changes
    DROP FUNCTION IF EXISTS public.get_public_calendar_events(TEXT, DATE, DATE);
    DROP FUNCTION IF EXISTS public.get_public_calendar_info(TEXT);

    -- 2. Create security definer function for fetching public calendar info
    CREATE OR REPLACE FUNCTION public.get_public_calendar_info(p_token TEXT)
    RETURNS TABLE (
      owner_name TEXT,
      owner_email TEXT,
      visibility VARCHAR(20),
      is_active BOOLEAN
    )
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $$
    BEGIN
      RETURN QUERY
      SELECT 
        p.full_name::TEXT as owner_name,
        p.email::TEXT as owner_email,
        l.visibility,
        l.is_active
      FROM public.public_calendar_links l
      JOIN public.profiles p ON p.id = l.user_id
      WHERE l.token = p_token AND l.is_active = true;
    END;
    $$;

    GRANT EXECUTE ON FUNCTION public.get_public_calendar_info TO anon, authenticated;

    -- 3. Create security definer function for fetching public events
    CREATE OR REPLACE FUNCTION public.get_public_calendar_events(
      p_token TEXT,
      p_start_date DATE,
      p_end_date DATE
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
    SECURITY DEFINER -- Bypass RLS so public users can query events safely
    SET search_path = public
    AS $$
    DECLARE
      v_user_id UUID;
      v_visibility VARCHAR(20);
    BEGIN
      -- Validate token and fetch sharing settings
      SELECT user_id, visibility INTO v_user_id, v_visibility
      FROM public.public_calendar_links
      WHERE token = p_token AND is_active = true;

      IF NOT FOUND THEN
        RETURN;
      END IF;

      -- Return filtered event details based on visibility setting
      RETURN QUERY
      SELECT 
        e.id,
        CASE 
          WHEN v_visibility = 'free_busy' THEN 'Bận'
          ELSE e.title
        END as title,
        CASE 
          WHEN v_visibility = 'free_busy' THEN NULL
          ELSE e.description
        END as description,
        e.start_date,
        e.start_time,
        e.end_date,
        e.end_time,
        e.all_day,
        CASE 
          WHEN v_visibility = 'free_busy' THEN NULL
          ELSE e.location
        END as location,
        CASE
          WHEN v_visibility = 'free_busy' THEN 'busy'
          ELSE e.event_type
        END as event_type,
        CASE
          WHEN v_visibility = 'free_busy' THEN NULL
          ELSE e.meeting_link
        END as meeting_link,
        CASE
          WHEN v_visibility = 'free_busy' THEN NULL
          ELSE e.organizer_name
        END as organizer_name,
        CASE
          WHEN v_visibility = 'free_busy' THEN NULL
          ELSE e.organizer_email
        END as organizer_email,
        CASE
          WHEN v_visibility = 'free_busy' THEN NULL
          ELSE e.attendees
        END as attendees,
        CASE
          WHEN v_visibility = 'free_busy' THEN 'busy'
          ELSE e.status
        END as status
      FROM public.calendar_events e
      WHERE e.created_by = v_user_id
        AND e.status != 'cancelled'
        AND e.start_date <= p_end_date
        AND e.end_date >= p_start_date;
    END;
    $$;

    GRANT EXECUTE ON FUNCTION public.get_public_calendar_events TO anon, authenticated;

    -- 4. Create security definer function for creating public booking events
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
      p_location TEXT DEFAULT 'Trực tuyến'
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

      -- Build attendees JSONB: guest and organizer
      v_attendees := jsonb_build_array(
        jsonb_build_object('name', p_attendee_name, 'email', p_attendee_email, 'role', 'guest'),
        jsonb_build_object('name', v_owner_name, 'email', v_owner_email, 'role', 'organizer')
      );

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
        attendees,
        status,
        organizer_id,
        organizer_name,
        organizer_email,
        created_by
      ) VALUES (
        p_title,
        p_description,
        'meeting',
        p_start_date,
        p_start_time,
        p_end_date,
        p_end_time,
        p_location,
        v_attendees,
        'scheduled',
        v_user_id,
        v_owner_name,
        v_owner_email,
        v_user_id
      )
      RETURNING id INTO v_new_event_id;

      RETURN jsonb_build_object(
        'success', true, 
        'event_id', v_new_event_id, 
        'message', 'Đặt lịch hẹn thành công!'
      );
    END;
    $$;

    GRANT EXECUTE ON FUNCTION public.create_public_booking_event TO anon, authenticated;
  `;

  const { data, error } = await supabase.rpc("exec_sql", { sql_query: sql });

  if (error) {
    console.error("❌ Failed to deploy public calendar schema:", error.message);
  } else {
    console.log("🎉 Successfully deployed public calendar schema!");
  }
}

deploySchema();
