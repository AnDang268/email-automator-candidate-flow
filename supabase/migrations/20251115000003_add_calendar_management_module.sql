-- ================================================================
-- MIGRATION: Calendar Management Module
-- ================================================================
-- Purpose: Unified calendar system for company-wide events
-- Features:
--   - Interview scheduling
--   - Company events
--   - Employee calendar
--   - HR calendar
--   - Meeting room bookings
-- Date: 2025-11-14
--
-- DEPENDENCY: Requires migration 20251110000000_create_interview_schedules.sql
-- ================================================================

-- Check dependencies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename = 'interview_schedules'
  ) THEN
    RAISE EXCEPTION 'Table interview_schedules does not exist. Please run migration 20251110000000_create_interview_schedules.sql first.';
  END IF;
END $$;

-- 1. CREATE CALENDAR EVENTS TABLE
-- ================================

CREATE TABLE IF NOT EXISTS calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Event basics
  title TEXT NOT NULL,
  description TEXT,
  event_type VARCHAR(50) NOT NULL, -- interview, meeting, holiday, training, time_off, etc.

  -- Time & Duration
  start_date DATE NOT NULL,
  start_time TIME,
  end_date DATE NOT NULL,
  end_time TIME,
  all_day BOOLEAN DEFAULT false,
  timezone VARCHAR(50) DEFAULT 'Asia/Ho_Chi_Minh',

  -- Location
  location TEXT,
  location_type VARCHAR(30), -- office, online, external
  meeting_link TEXT,
  meeting_room_id UUID,

  -- Participants
  organizer_id UUID REFERENCES auth.users(id),
  organizer_name TEXT,
  organizer_email TEXT,

  -- Attendees (JSONB array)
  attendees JSONB DEFAULT '[]'::jsonb,
  -- Format: [{"user_id": "uuid", "name": "string", "email": "string", "status": "pending|accepted|declined"}]

  -- Related entities
  related_entity_type VARCHAR(50), -- candidate, employee, application, etc.
  related_entity_id UUID,

  -- Interview-specific (when event_type = 'interview')
  interview_schedule_id UUID REFERENCES interview_schedules(id) ON DELETE SET NULL,
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id) ON DELETE SET NULL,

  -- Recurrence
  is_recurring BOOLEAN DEFAULT false,
  recurrence_rule TEXT, -- RRULE format (e.g., "FREQ=WEEKLY;BYDAY=MO,WE,FR")
  recurrence_end_date DATE,

  -- Reminders
  reminders JSONB DEFAULT '[]'::jsonb,
  -- Format: [{"minutes_before": 15, "method": "email|notification"}]

  -- Google Calendar sync
  google_calendar_id TEXT,
  google_event_id TEXT,
  sync_status VARCHAR(20) DEFAULT 'pending', -- pending, synced, failed
  last_synced_at TIMESTAMPTZ,
  sync_error TEXT,

  -- Status
  status VARCHAR(20) DEFAULT 'scheduled', -- scheduled, cancelled, completed, rescheduled
  visibility VARCHAR(20) DEFAULT 'public', -- public, private, confidential

  -- Metadata
  notes TEXT,
  tags TEXT[],
  custom_fields JSONB DEFAULT '{}'::jsonb,

  -- Audit
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE calendar_events IS
  'Unified calendar system for all company events (interviews, meetings, holidays, etc.)';

COMMENT ON COLUMN calendar_events.event_type IS
  'Event category: interview, meeting, holiday, training, time_off, onboarding, performance_review, career_fair, etc.';

COMMENT ON COLUMN calendar_events.attendees IS
  'Array of attendees with their status: [{"user_id", "name", "email", "status": "pending|accepted|declined"}]';


-- 2. CREATE INDEXES
-- ==================

CREATE INDEX idx_calendar_events_dates
  ON calendar_events(start_date, end_date);

CREATE INDEX idx_calendar_events_type
  ON calendar_events(event_type);

CREATE INDEX idx_calendar_events_organizer
  ON calendar_events(organizer_id);

CREATE INDEX idx_calendar_events_status
  ON calendar_events(status);

CREATE INDEX idx_calendar_events_google
  ON calendar_events(google_event_id) WHERE google_event_id IS NOT NULL;

CREATE INDEX idx_calendar_events_interview
  ON calendar_events(interview_schedule_id) WHERE interview_schedule_id IS NOT NULL;

CREATE INDEX idx_calendar_events_candidate
  ON calendar_events(candidate_id) WHERE candidate_id IS NOT NULL;

-- GIN index for attendees JSONB
CREATE INDEX idx_calendar_events_attendees
  ON calendar_events USING GIN (attendees);

-- GIN index for tags array
CREATE INDEX idx_calendar_events_tags
  ON calendar_events USING GIN (tags);


-- 3. CREATE EVENT TYPES ENUM TABLE
-- ==================================

CREATE TABLE IF NOT EXISTS calendar_event_types (
  code VARCHAR(50) PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  color VARCHAR(7), -- Hex color code
  icon TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed default event types
INSERT INTO calendar_event_types (code, name, description, color, icon) VALUES
  ('interview', 'Phỏng vấn', 'Lịch phỏng vấn ứng viên', '#3b82f6', 'users'),
  ('meeting', 'Họp', 'Cuộc họp nội bộ', '#8b5cf6', 'video'),
  ('holiday', 'Nghỉ lễ', 'Ngày nghỉ lễ công ty', '#ef4444', 'calendar'),
  ('training', 'Đào tạo', 'Buổi đào tạo/training', '#f59e0b', 'book-open'),
  ('time_off', 'Nghỉ phép', 'Đơn xin nghỉ phép', '#10b981', 'clock'),
  ('onboarding', 'Onboarding', 'Lịch onboarding nhân viên mới', '#06b6d4', 'user-plus'),
  ('performance_review', 'Đánh giá', 'Đánh giá hiệu suất', '#ec4899', 'star'),
  ('career_fair', 'Hội chợ việc làm', 'Sự kiện tuyển dụng', '#14b8a6', 'briefcase'),
  ('company_event', 'Sự kiện công ty', 'Team building, party, etc.', '#a855f7', 'gift')
ON CONFLICT (code) DO NOTHING;


-- 4. CREATE MEETING ROOMS TABLE
-- ===============================

CREATE TABLE IF NOT EXISTS meeting_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT,
  capacity INTEGER,
  equipment TEXT[], -- ['projector', 'whiteboard', 'video_conference', etc.]
  is_available BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed sample meeting rooms
INSERT INTO meeting_rooms (name, location, capacity, equipment) VALUES
  ('Phòng họp A', 'Tầng 1', 10, ARRAY['projector', 'whiteboard', 'video_conference']),
  ('Phòng họp B', 'Tầng 1', 6, ARRAY['whiteboard', 'tv']),
  ('Phòng họp C', 'Tầng 2', 20, ARRAY['projector', 'sound_system', 'video_conference'])
ON CONFLICT DO NOTHING;


-- 5. CREATE GOOGLE CALENDAR CONFIG TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS google_calendar_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- OAuth tokens
  access_token TEXT,
  refresh_token TEXT,
  token_expiry TIMESTAMPTZ,

  -- Calendar settings
  primary_calendar_id TEXT,
  sync_enabled BOOLEAN DEFAULT false,
  last_sync_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id)
);


-- 6. CREATE HELPER FUNCTIONS
-- ============================

-- Function to get user's calendar events
CREATE OR REPLACE FUNCTION get_user_calendar_events(
  user_uuid UUID,
  start_date_param DATE,
  end_date_param DATE
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  event_type VARCHAR(50),
  start_date DATE,
  start_time TIME,
  end_date DATE,
  end_time TIME,
  location TEXT,
  status VARCHAR(20),
  is_organizer BOOLEAN,
  is_attendee BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    e.id,
    e.title,
    e.description,
    e.event_type,
    e.start_date,
    e.start_time,
    e.end_date,
    e.end_time,
    e.location,
    e.status,
    (e.organizer_id = user_uuid) as is_organizer,
    (e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text))) as is_attendee
  FROM calendar_events e
  WHERE
    e.start_date <= end_date_param
    AND e.end_date >= start_date_param
    AND (
      e.organizer_id = user_uuid
      OR e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text))
      OR e.visibility = 'public'
    )
  ORDER BY e.start_date, e.start_time;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Function to check room availability
CREATE OR REPLACE FUNCTION is_room_available(
  room_uuid UUID,
  check_date DATE,
  check_start_time TIME,
  check_end_time TIME
)
RETURNS BOOLEAN AS $$
DECLARE
  conflict_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO conflict_count
  FROM calendar_events
  WHERE
    meeting_room_id = room_uuid
    AND start_date = check_date
    AND status = 'scheduled'
    AND (
      (start_time, end_time) OVERLAPS (check_start_time, check_end_time)
    );

  RETURN conflict_count = 0;
END;
$$ LANGUAGE plpgsql;


-- Function to auto-create calendar event when interview is scheduled
CREATE OR REPLACE FUNCTION auto_create_calendar_event_for_interview()
RETURNS TRIGGER AS $$
BEGIN
  -- Create calendar event for interview
  INSERT INTO calendar_events (
    title,
    description,
    event_type,
    start_date,
    start_time,
    end_date,
    end_time,
    location,
    location_type,
    meeting_link,
    organizer_id,
    organizer_name,
    organizer_email,
    attendees,
    interview_schedule_id,
    candidate_id,
    application_id,
    reminders,
    created_by
  ) VALUES (
    'Phỏng vấn: ' || NEW.candidate_name || ' - ' || NEW.position,
    'Phỏng vấn vòng ' || NEW.interview_round || ' cho vị trí ' || NEW.position,
    'interview',
    NEW.scheduled_date,
    NEW.scheduled_time,
    NEW.scheduled_date,
    (NEW.scheduled_time::time + (NEW.duration_minutes || ' minutes')::interval)::time,
    NEW.location,
    NEW.location_type,
    NEW.meeting_link,
    NEW.created_by,
    'HR Department',
    'nhansu@kienthanhtin.com',
    jsonb_build_array(
      jsonb_build_object(
        'user_id', NEW.interviewer_id::text,
        'name', NEW.interviewer_name,
        'email', NEW.interviewer_email,
        'status', 'pending'
      )
    ),
    NEW.id,
    NEW.candidate_id,
    NEW.application_id,
    '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb,
    NEW.created_by
  );

  RAISE NOTICE 'Created calendar event for interview schedule %', NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 7. CREATE TRIGGERS
-- ===================

-- Trigger to auto-create calendar event for interviews
DROP TRIGGER IF EXISTS trigger_auto_create_calendar_event_for_interview
  ON interview_schedules;

CREATE TRIGGER trigger_auto_create_calendar_event_for_interview
  AFTER INSERT ON interview_schedules
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_calendar_event_for_interview();


-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_calendar_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_calendar_events_updated_at
  BEFORE UPDATE ON calendar_events
  FOR EACH ROW
  EXECUTE FUNCTION update_calendar_events_updated_at();


-- 8. ROW LEVEL SECURITY
-- =======================

ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_event_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE google_calendar_config ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view public events or events they're involved in
CREATE POLICY calendar_events_select_policy ON calendar_events
  FOR SELECT
  TO authenticated
  USING (
    visibility = 'public'
    OR organizer_id = auth.uid()
    OR attendees @> jsonb_build_array(jsonb_build_object('user_id', auth.uid()::text))
  );

-- Policy: Users can create events
CREATE POLICY calendar_events_insert_policy ON calendar_events
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Policy: Users can update their own events
CREATE POLICY calendar_events_update_policy ON calendar_events
  FOR UPDATE
  TO authenticated
  USING (organizer_id = auth.uid());

-- Policy: Users can delete their own events
CREATE POLICY calendar_events_delete_policy ON calendar_events
  FOR DELETE
  TO authenticated
  USING (organizer_id = auth.uid());

-- Event types: Everyone can read
CREATE POLICY calendar_event_types_select_policy ON calendar_event_types
  FOR SELECT TO authenticated USING (true);

-- Meeting rooms: Everyone can read
CREATE POLICY meeting_rooms_select_policy ON meeting_rooms
  FOR SELECT TO authenticated USING (true);

-- Google config: Users can only access their own
CREATE POLICY google_calendar_config_all_policy ON google_calendar_config
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());


-- 9. CREATE VIEWS
-- =================

-- View: Upcoming interviews
CREATE OR REPLACE VIEW upcoming_interviews AS
SELECT
  e.*,
  c.full_name as candidate_name,
  s.interviewer_name,
  a.position,
  s.interview_round
FROM calendar_events e
LEFT JOIN interview_schedules s ON e.interview_schedule_id = s.id
LEFT JOIN candidates c ON s.candidate_id = c.id
LEFT JOIN applications a ON s.application_id = a.id
WHERE
  e.event_type = 'interview'
  AND e.start_date >= CURRENT_DATE
  AND e.status != 'cancelled'
ORDER BY e.start_date, e.start_time;

-- View: Today's events
CREATE OR REPLACE VIEW todays_events AS
SELECT * FROM calendar_events
WHERE start_date = CURRENT_DATE
  AND status = 'scheduled'
ORDER BY start_time;


-- 10. GRANT PERMISSIONS
-- =======================

GRANT SELECT ON calendar_events TO authenticated;
GRANT INSERT, UPDATE, DELETE ON calendar_events TO authenticated;

GRANT SELECT ON calendar_event_types TO authenticated;
GRANT SELECT ON meeting_rooms TO authenticated;

GRANT SELECT ON upcoming_interviews TO authenticated;
GRANT SELECT ON todays_events TO authenticated;

GRANT EXECUTE ON FUNCTION get_user_calendar_events TO authenticated;
GRANT EXECUTE ON FUNCTION is_room_available TO authenticated;


-- 11. VERIFICATION
-- ==================

DO $$
DECLARE
  table_count INTEGER;
  index_count INTEGER;
  function_count INTEGER;
BEGIN
  -- Count tables
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables
  WHERE table_name IN (
    'calendar_events',
    'calendar_event_types',
    'meeting_rooms',
    'google_calendar_config'
  );

  -- Count indexes
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes
  WHERE indexname LIKE 'idx_calendar%';

  -- Count functions
  SELECT COUNT(*) INTO function_count
  FROM pg_proc
  WHERE proname IN (
    'get_user_calendar_events',
    'is_room_available',
    'auto_create_calendar_event_for_interview'
  );

  RAISE NOTICE '✅ Calendar Management Module migration completed';
  RAISE NOTICE '📊 Tables created: %', table_count;
  RAISE NOTICE '📊 Indexes created: %', index_count;
  RAISE NOTICE '📊 Functions created: %', function_count;
  RAISE NOTICE '';
  RAISE NOTICE '📅 Event types available:';
  RAISE NOTICE '   - interview (Phỏng vấn)';
  RAISE NOTICE '   - meeting (Họp)';
  RAISE NOTICE '   - holiday (Nghỉ lễ)';
  RAISE NOTICE '   - training (Đào tạo)';
  RAISE NOTICE '   - time_off (Nghỉ phép)';
  RAISE NOTICE '   - onboarding (Onboarding)';
  RAISE NOTICE '   - performance_review (Đánh giá)';
  RAISE NOTICE '   - career_fair (Hội chợ việc làm)';
  RAISE NOTICE '   - company_event (Sự kiện công ty)';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Features:';
  RAISE NOTICE '   ✓ Auto-create calendar events for interviews';
  RAISE NOTICE '   ✓ Meeting room booking system';
  RAISE NOTICE '   ✓ Google Calendar sync ready';
  RAISE NOTICE '   ✓ Recurring events support';
  RAISE NOTICE '   ✓ Attendee management';
  RAISE NOTICE '   ✓ Email reminders';
END $$;
