-- 1. DROP EXISTING SELECT POLICY AND PREPARE FOR ALL POLICY
DROP POLICY IF EXISTS calendar_event_types_select_policy ON calendar_event_types;
DROP POLICY IF EXISTS calendar_event_types_all_policy ON calendar_event_types;

-- 2. CREATE POLICY TO ALLOW ALL OPERATIONS FOR AUTHENTICATED USERS
CREATE POLICY calendar_event_types_all_policy ON calendar_event_types
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 3. GRANT PERMISSIONS ON CALENDAR_EVENT_TYPES
GRANT SELECT, INSERT, UPDATE, DELETE ON calendar_event_types TO authenticated;
