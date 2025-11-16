-- ================================================================
-- MIGRATION: Ensure Calendar Tables & Functions Exist
-- ================================================================
-- Purpose: Fix 406/400 errors by ensuring all calendar objects exist
-- Fixes:
--   - 406 Not Acceptable on google_calendar_config
--   - 400 Bad Request on get_accessible_calendar_events RPC
-- Date: 2025-11-16
-- ================================================================

-- 1. CREATE CALENDAR_EVENTS TABLE (if not exists)
-- ================================================

CREATE TABLE IF NOT EXISTS calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  event_type VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  start_time TIME,
  end_date DATE NOT NULL,
  end_time TIME,
  all_day BOOLEAN DEFAULT false,
  timezone VARCHAR(50) DEFAULT 'Asia/Ho_Chi_Minh',
  location TEXT,
  location_type VARCHAR(30),
  meeting_link TEXT,
  meeting_room_id UUID,
  organizer_id UUID REFERENCES auth.users(id),
  organizer_name TEXT,
  organizer_email TEXT,
  attendees JSONB DEFAULT '[]'::jsonb,
  related_entity_type VARCHAR(50),
  related_entity_id UUID,
  interview_schedule_id UUID,
  candidate_id UUID,
  application_id UUID,
  is_recurring BOOLEAN DEFAULT false,
  recurrence_rule TEXT,
  recurrence_end_date DATE,
  reminders JSONB DEFAULT '[]'::jsonb,
  google_calendar_id TEXT,
  google_event_id TEXT,
  sync_status VARCHAR(20) DEFAULT 'pending',
  last_synced_at TIMESTAMPTZ,
  sync_error TEXT,
  status VARCHAR(20) DEFAULT 'scheduled',
  visibility VARCHAR(20) DEFAULT 'public',
  notes TEXT,
  tags TEXT[],
  custom_fields JSONB DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CREATE CALENDAR_EVENT_TYPES TABLE (if not exists)
-- =====================================================

CREATE TABLE IF NOT EXISTS calendar_event_types (
  code VARCHAR(50) PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  color VARCHAR(7),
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

-- 3. CREATE MEETING_ROOMS TABLE (if not exists)
-- ===============================================

CREATE TABLE IF NOT EXISTS meeting_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT,
  capacity INTEGER,
  equipment TEXT[],
  is_available BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed sample meeting rooms
INSERT INTO meeting_rooms (name, location, capacity, equipment)
SELECT 'Phòng họp A', 'Tầng 1', 10, ARRAY['projector', 'whiteboard', 'video_conference']
WHERE NOT EXISTS (SELECT 1 FROM meeting_rooms WHERE name = 'Phòng họp A');

INSERT INTO meeting_rooms (name, location, capacity, equipment)
SELECT 'Phòng họp B', 'Tầng 1', 6, ARRAY['whiteboard', 'tv']
WHERE NOT EXISTS (SELECT 1 FROM meeting_rooms WHERE name = 'Phòng họp B');

INSERT INTO meeting_rooms (name, location, capacity, equipment)
SELECT 'Phòng họp C', 'Tầng 2', 20, ARRAY['projector', 'sound_system', 'video_conference']
WHERE NOT EXISTS (SELECT 1 FROM meeting_rooms WHERE name = 'Phòng họp C');

-- 4. CREATE GOOGLE_CALENDAR_CONFIG TABLE (if not exists)
-- ========================================================

CREATE TABLE IF NOT EXISTS google_calendar_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token TEXT,
  refresh_token TEXT,
  token_expiry TIMESTAMPTZ,
  primary_calendar_id TEXT,
  sync_enabled BOOLEAN DEFAULT false,
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 5. CREATE CALENDAR_SHARES TABLE (if not exists)
-- =================================================

CREATE TABLE IF NOT EXISTS calendar_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  can_view BOOLEAN DEFAULT true,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  shared_at TIMESTAMPTZ DEFAULT NOW(),
  shared_by UUID REFERENCES auth.users(id),
  notes TEXT,
  status VARCHAR(20) DEFAULT 'active',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(calendar_owner_id, shared_with_user_id)
);

-- 6. CREATE INDEXES (if not exist)
-- ==================================

CREATE INDEX IF NOT EXISTS idx_calendar_events_dates ON calendar_events(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_calendar_events_type ON calendar_events(event_type);
CREATE INDEX IF NOT EXISTS idx_calendar_events_organizer ON calendar_events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_calendar_events_status ON calendar_events(status);
CREATE INDEX IF NOT EXISTS idx_calendar_events_created_by ON calendar_events(created_by);
CREATE INDEX IF NOT EXISTS idx_calendar_shares_owner ON calendar_shares(calendar_owner_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_calendar_shares_shared_with ON calendar_shares(shared_with_user_id) WHERE status = 'active';

-- 7. CREATE RPC FUNCTION: get_accessible_calendar_events
-- ========================================================

CREATE OR REPLACE FUNCTION get_accessible_calendar_events(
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
  all_day BOOLEAN,
  location TEXT,
  location_type VARCHAR(30),
  meeting_link TEXT,
  meeting_room_id UUID,
  organizer_id UUID,
  organizer_name TEXT,
  organizer_email TEXT,
  attendees JSONB,
  status VARCHAR(20),
  visibility VARCHAR(20),
  notes TEXT,
  tags TEXT[],
  related_entity_type VARCHAR(50),
  related_entity_id UUID,
  interview_schedule_id UUID,
  candidate_id UUID,
  application_id UUID,
  google_calendar_id TEXT,
  google_event_id TEXT,
  sync_status VARCHAR(20),
  reminders JSONB,
  is_recurring BOOLEAN,
  recurrence_rule TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  access_level TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    e.id,
    e.title,
    e.description,
    e.event_type,
    e.start_date,
    e.start_time,
    e.end_date,
    e.end_time,
    e.all_day,
    e.location,
    e.location_type,
    e.meeting_link,
    e.meeting_room_id,
    e.organizer_id,
    e.organizer_name,
    e.organizer_email,
    e.attendees,
    e.status,
    e.visibility,
    e.notes,
    e.tags,
    e.related_entity_type,
    e.related_entity_id,
    e.interview_schedule_id,
    e.candidate_id,
    e.application_id,
    e.google_calendar_id,
    e.google_event_id,
    e.sync_status,
    e.reminders,
    e.is_recurring,
    e.recurrence_rule,
    e.created_by,
    e.created_at,
    e.updated_at,
    CASE
      WHEN e.organizer_id = user_uuid OR e.created_by = user_uuid THEN 'owner'
      WHEN e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text)) THEN 'attendee'
      WHEN EXISTS (
        SELECT 1 FROM calendar_shares cs
        WHERE cs.calendar_owner_id = e.organizer_id
          AND cs.shared_with_user_id = user_uuid
          AND cs.status = 'active'
          AND cs.can_view = true
          AND (cs.expires_at IS NULL OR cs.expires_at > NOW())
      ) THEN 'shared'
      WHEN e.visibility = 'public' THEN 'public'
      ELSE 'none'
    END as access_level
  FROM calendar_events e
  WHERE
    e.start_date <= end_date_param
    AND e.end_date >= start_date_param
    AND (
      -- User is organizer or creator
      e.organizer_id = user_uuid
      OR e.created_by = user_uuid

      -- User is attendee
      OR e.attendees @> jsonb_build_array(jsonb_build_object('user_id', user_uuid::text))

      -- Calendar is shared with user
      OR EXISTS (
        SELECT 1 FROM calendar_shares cs
        WHERE cs.calendar_owner_id = e.organizer_id
          AND cs.shared_with_user_id = user_uuid
          AND cs.status = 'active'
          AND cs.can_view = true
          AND (cs.expires_at IS NULL OR cs.expires_at > NOW())
      )

      -- Event is public
      OR e.visibility = 'public'
    )
  ORDER BY e.start_date, e.start_time;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. ENABLE RLS (if not already enabled)
-- ========================================

DO $$
BEGIN
  -- Enable RLS on tables
  ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
  ALTER TABLE calendar_event_types ENABLE ROW LEVEL SECURITY;
  ALTER TABLE meeting_rooms ENABLE ROW LEVEL SECURITY;
  ALTER TABLE google_calendar_config ENABLE ROW LEVEL SECURITY;
  ALTER TABLE calendar_shares ENABLE ROW LEVEL SECURITY;
EXCEPTION WHEN OTHERS THEN
  -- Tables might already have RLS enabled
  NULL;
END $$;

-- 9. CREATE RLS POLICIES (drop and recreate to ensure correct version)
-- ======================================================================

-- Calendar Events Policies
DROP POLICY IF EXISTS calendar_events_select_policy ON calendar_events;
CREATE POLICY calendar_events_select_policy ON calendar_events
  FOR SELECT
  TO authenticated
  USING (
    visibility = 'public'
    OR organizer_id = auth.uid()
    OR created_by = auth.uid()
    OR attendees @> jsonb_build_array(jsonb_build_object('user_id', auth.uid()::text))
    OR EXISTS (
      SELECT 1 FROM calendar_shares
      WHERE calendar_owner_id = calendar_events.organizer_id
        AND shared_with_user_id = auth.uid()
        AND status = 'active'
        AND can_view = true
        AND (expires_at IS NULL OR expires_at > NOW())
    )
  );

DROP POLICY IF EXISTS calendar_events_insert_policy ON calendar_events;
CREATE POLICY calendar_events_insert_policy ON calendar_events
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS calendar_events_update_policy ON calendar_events;
CREATE POLICY calendar_events_update_policy ON calendar_events
  FOR UPDATE
  TO authenticated
  USING (organizer_id = auth.uid() OR created_by = auth.uid());

DROP POLICY IF EXISTS calendar_events_delete_policy ON calendar_events;
CREATE POLICY calendar_events_delete_policy ON calendar_events
  FOR DELETE
  TO authenticated
  USING (organizer_id = auth.uid() OR created_by = auth.uid());

-- Event Types Policy
DROP POLICY IF EXISTS calendar_event_types_select_policy ON calendar_event_types;
CREATE POLICY calendar_event_types_select_policy ON calendar_event_types
  FOR SELECT TO authenticated USING (true);

-- Meeting Rooms Policy
DROP POLICY IF EXISTS meeting_rooms_select_policy ON meeting_rooms;
CREATE POLICY meeting_rooms_select_policy ON meeting_rooms
  FOR SELECT TO authenticated USING (true);

-- Google Calendar Config Policy
DROP POLICY IF EXISTS google_calendar_config_all_policy ON google_calendar_config;
CREATE POLICY google_calendar_config_all_policy ON google_calendar_config
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Calendar Shares Policies
DROP POLICY IF EXISTS calendar_shares_select_policy ON calendar_shares;
CREATE POLICY calendar_shares_select_policy ON calendar_shares
  FOR SELECT
  TO authenticated
  USING (
    calendar_owner_id = auth.uid()
    OR shared_with_user_id = auth.uid()
  );

DROP POLICY IF EXISTS calendar_shares_insert_policy ON calendar_shares;
CREATE POLICY calendar_shares_insert_policy ON calendar_shares
  FOR INSERT
  TO authenticated
  WITH CHECK (calendar_owner_id = auth.uid());

DROP POLICY IF EXISTS calendar_shares_update_policy ON calendar_shares;
CREATE POLICY calendar_shares_update_policy ON calendar_shares
  FOR UPDATE
  TO authenticated
  USING (calendar_owner_id = auth.uid());

DROP POLICY IF EXISTS calendar_shares_delete_policy ON calendar_shares;
CREATE POLICY calendar_shares_delete_policy ON calendar_shares
  FOR DELETE
  TO authenticated
  USING (
    calendar_owner_id = auth.uid()
    OR shared_with_user_id = auth.uid()
  );

-- 10. GRANT PERMISSIONS
-- ======================

GRANT SELECT, INSERT, UPDATE, DELETE ON calendar_events TO authenticated;
GRANT SELECT ON calendar_event_types TO authenticated;
GRANT SELECT ON meeting_rooms TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON google_calendar_config TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON calendar_shares TO authenticated;

GRANT EXECUTE ON FUNCTION get_accessible_calendar_events TO authenticated;

-- 11. VERIFICATION
-- =================

DO $$
DECLARE
  table_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_name IN (
    'calendar_events',
    'calendar_event_types',
    'meeting_rooms',
    'google_calendar_config',
    'calendar_shares'
  );

  RAISE NOTICE '✅ Calendar tables migration completed';
  RAISE NOTICE '📊 Tables verified: %/5', table_count;
  RAISE NOTICE '✅ RPC function get_accessible_calendar_events created/updated';
  RAISE NOTICE '✅ RLS policies applied';
  RAISE NOTICE '✅ Permissions granted';
END $$;
