-- Grant all privileges to authenticated users on meeting_rooms
GRANT ALL ON public.meeting_rooms TO authenticated;

-- Drop select policy and create all policy for authenticated users
DROP POLICY IF EXISTS meeting_rooms_select_policy ON public.meeting_rooms;
DROP POLICY IF EXISTS meeting_rooms_all_policy ON public.meeting_rooms;

CREATE POLICY meeting_rooms_all_policy ON public.meeting_rooms
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
