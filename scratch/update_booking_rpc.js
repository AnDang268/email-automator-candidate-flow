import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const envPath = path.resolve(".env");
const envContent = fs.readFileSync(envPath, "utf-8");
const env = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let value = match[2] || "";
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    env[key] = value.trim();
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function deploy() {
  console.log("Updating create_public_booking_event RPC with additional fields...");
  
  const sql = `
    -- Drop old function
    DROP FUNCTION IF EXISTS public.create_public_booking_event(TEXT, TEXT, TEXT, DATE, TIME, DATE, TIME, TEXT, TEXT, TEXT);
    
    -- Create updated security definer function for creating public booking events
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
      p_additional_attendees JSONB DEFAULT '[]'::jsonb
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
        v_attendees,
        'scheduled',
        v_user_id,
        v_owner_name,
        v_owner_email,
        v_user_id
      )
      RETURNING id INTO v_new_event_id;

      -- Create notification queue entries for ALL attendees except organizer (who already knows)
      -- Guest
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
        created_by
      ) VALUES (
        'calendar_event',
        v_new_event_id,
        1,
        'Xác nhận lịch hẹn: ' || p_title,
        '<h2>Xác nhận lịch hẹn</h2><p>Lịch hẹn <strong>' || p_title || '</strong> đã được tạo thành công với ' || v_owner_name || '.</p><p><strong>Thời gian:</strong> ' || to_char(p_start_date, 'DD/MM/YYYY') || ' lúc ' || to_char(p_start_time, 'HH24:MI') || '</p><p><strong>Địa điểm:</strong> ' || COALESCE(p_location, 'Trực tuyến') || '</p>',
        p_attendee_email,
        p_attendee_name,
        NOW(),
        'PENDING',
        v_user_id
      );

      -- Additional Attendees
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
          created_by
        )
        SELECT 
          'calendar_event',
          v_new_event_id,
          1,
          'Mời tham gia lịch hẹn: ' || p_title,
          '<h2>Mời tham gia lịch hẹn</h2><p>Bạn được mời tham gia lịch hẹn <strong>' || p_title || '</strong> tổ chức bởi ' || p_attendee_name || ' và ' || v_owner_name || '.</p><p><strong>Thời gian:</strong> ' || to_char(p_start_date, 'DD/MM/YYYY') || ' lúc ' || to_char(p_start_time, 'HH24:MI') || '</p><p><strong>Địa điểm:</strong> ' || COALESCE(p_location, 'Trực tuyến') || '</p>',
          val->>'email',
          COALESCE(val->>'name', 'Khách mời'),
          NOW(),
          'PENDING',
          v_user_id
        FROM jsonb_array_elements(p_additional_attendees) AS val;
      END IF;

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
    console.error("Error deploying updated function:", error.message);
  } else {
    console.log("🎉 Successfully updated create_public_booking_event RPC!");
  }
}

deploy();
