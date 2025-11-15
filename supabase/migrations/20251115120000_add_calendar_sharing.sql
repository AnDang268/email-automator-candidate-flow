-- ================================================================
-- MIGRATION: Calendar Sharing System
-- ================================================================
-- Purpose: Allow users to share calendars with others and receive shared calendars
-- Date: 2025-11-15
-- ================================================================

-- 1. CREATE CALENDAR_SHARES TABLE
-- =================================

CREATE TABLE IF NOT EXISTS calendar_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Sharing info
  calendar_owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Permissions
  can_view BOOLEAN DEFAULT true,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,

  -- Share metadata
  shared_at TIMESTAMPTZ DEFAULT NOW(),
  shared_by UUID REFERENCES auth.users(id),
  notes TEXT,

  -- Status
  status VARCHAR(20) DEFAULT 'active', -- active, revoked, expired
  expires_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Prevent duplicate shares
  UNIQUE(calendar_owner_id, shared_with_user_id)
);

COMMENT ON TABLE calendar_shares IS
  'Manages calendar sharing between users - allows users to view and optionally edit other users calendars';

COMMENT ON COLUMN calendar_shares.calendar_owner_id IS
  'The user who owns the calendar being shared';

COMMENT ON COLUMN calendar_shares.shared_with_user_id IS
  'The user who is receiving the shared calendar access';


-- 2. CREATE INDEXES
-- ==================

CREATE INDEX IF NOT EXISTS idx_calendar_shares_owner
  ON calendar_shares(calendar_owner_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_calendar_shares_shared_with
  ON calendar_shares(shared_with_user_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_calendar_shares_status
  ON calendar_shares(status);


-- 3. CREATE HELPER FUNCTIONS
-- ============================

-- Function to check if user has access to view another user's calendar
CREATE OR REPLACE FUNCTION can_view_user_calendar(
  viewer_uuid UUID,
  calendar_owner_uuid UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  -- User can always view their own calendar
  IF viewer_uuid = calendar_owner_uuid THEN
    RETURN true;
  END IF;

  -- Check if calendar is shared with viewer
  RETURN EXISTS (
    SELECT 1 FROM calendar_shares
    WHERE calendar_owner_id = calendar_owner_uuid
      AND shared_with_user_id = viewer_uuid
      AND status = 'active'
      AND can_view = true
      AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Function to get all events user has access to (own + shared + attended)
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
    e.*,
    CASE
      WHEN e.organizer_id = user_uuid THEN 'owner'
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
      -- User is organizer
      e.organizer_id = user_uuid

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


-- 4. UPDATE RLS POLICIES
-- ========================

-- Drop old SELECT policy
DROP POLICY IF EXISTS calendar_events_select_policy ON calendar_events;

-- Create new SELECT policy that includes shared calendars
CREATE POLICY calendar_events_select_policy ON calendar_events
  FOR SELECT
  TO authenticated
  USING (
    -- Public events
    visibility = 'public'

    -- User is organizer
    OR organizer_id = auth.uid()

    -- User is attendee
    OR attendees @> jsonb_build_array(jsonb_build_object('user_id', auth.uid()::text))

    -- Calendar is shared with user
    OR EXISTS (
      SELECT 1 FROM calendar_shares
      WHERE calendar_owner_id = calendar_events.organizer_id
        AND shared_with_user_id = auth.uid()
        AND status = 'active'
        AND can_view = true
        AND (expires_at IS NULL OR expires_at > NOW())
    )
  );

-- Policy for calendar_shares: Users can view shares they own or received
CREATE POLICY calendar_shares_select_policy ON calendar_shares
  FOR SELECT
  TO authenticated
  USING (
    calendar_owner_id = auth.uid()
    OR shared_with_user_id = auth.uid()
  );

-- Policy: Users can create shares for their own calendar
CREATE POLICY calendar_shares_insert_policy ON calendar_shares
  FOR INSERT
  TO authenticated
  WITH CHECK (calendar_owner_id = auth.uid());

-- Policy: Users can update their own shares
CREATE POLICY calendar_shares_update_policy ON calendar_shares
  FOR UPDATE
  TO authenticated
  USING (calendar_owner_id = auth.uid());

-- Policy: Users can delete their own shares or shares given to them
CREATE POLICY calendar_shares_delete_policy ON calendar_shares
  FOR DELETE
  TO authenticated
  USING (
    calendar_owner_id = auth.uid()
    OR shared_with_user_id = auth.uid()
  );

-- Enable RLS
ALTER TABLE calendar_shares ENABLE ROW LEVEL SECURITY;


-- 5. CREATE TRIGGERS
-- ===================

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_calendar_shares_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_calendar_shares_updated_at
  BEFORE UPDATE ON calendar_shares
  FOR EACH ROW
  EXECUTE FUNCTION update_calendar_shares_updated_at();


-- 6. CREATE VIEWS
-- =================

-- View: My shared calendars (calendars I shared with others)
CREATE OR REPLACE VIEW my_shared_calendars AS
SELECT
  cs.*,
  p.full_name as shared_with_name,
  p.email as shared_with_email
FROM calendar_shares cs
LEFT JOIN profiles p ON p.id = cs.shared_with_user_id
WHERE cs.calendar_owner_id = auth.uid()
  AND cs.status = 'active'
ORDER BY cs.shared_at DESC;

-- View: Calendars shared with me
CREATE OR REPLACE VIEW calendars_shared_with_me AS
SELECT
  cs.*,
  p.full_name as owner_name,
  p.email as owner_email
FROM calendar_shares cs
LEFT JOIN profiles p ON p.id = cs.calendar_owner_id
WHERE cs.shared_with_user_id = auth.uid()
  AND cs.status = 'active'
  AND (cs.expires_at IS NULL OR cs.expires_at > NOW())
ORDER BY cs.shared_at DESC;


-- 7. GRANT PERMISSIONS
-- ======================

GRANT SELECT ON calendar_shares TO authenticated;
GRANT INSERT ON calendar_shares TO authenticated;
GRANT UPDATE ON calendar_shares TO authenticated;
GRANT DELETE ON calendar_shares TO authenticated;

GRANT SELECT ON my_shared_calendars TO authenticated;
GRANT SELECT ON calendars_shared_with_me TO authenticated;


-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Calendar sharing system created successfully';
  RAISE NOTICE '✅ Table: calendar_shares';
  RAISE NOTICE '✅ Functions: can_view_user_calendar, get_accessible_calendar_events';
  RAISE NOTICE '✅ Updated RLS policies for shared calendar access';
  RAISE NOTICE '✅ Views: my_shared_calendars, calendars_shared_with_me';
END $$;
