-- Migration: Allow anonymous users to view meeting rooms on public page
-- Date: 2026-08-19

-- 1. Grant SELECT on meeting_rooms to anon
GRANT SELECT ON public.meeting_rooms TO anon;

-- 2. Create select policy for anon on meeting_rooms
DROP POLICY IF EXISTS meeting_rooms_select_anon_policy ON public.meeting_rooms;
CREATE POLICY meeting_rooms_select_anon_policy ON public.meeting_rooms
  FOR SELECT TO anon USING (true);
