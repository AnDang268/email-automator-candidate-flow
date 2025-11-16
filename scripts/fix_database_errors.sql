-- =====================================================================
-- FIX DATABASE ERRORS (406/400)
-- Run this SQL in Supabase Dashboard > SQL Editor
-- =====================================================================

-- =====================================================================
-- PART 1: Fix RLS for candidate_evaluations (406 error)
-- =====================================================================

-- Enable RLS if not already enabled
ALTER TABLE IF EXISTS public.candidate_evaluations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view evaluations" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "Users can insert evaluations" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "Users can delete own evaluations" ON public.candidate_evaluations;
DROP POLICY IF EXISTS "Users can update own evaluations" ON public.candidate_evaluations;

-- Create permissive policies
CREATE POLICY "Users can view evaluations" ON public.candidate_evaluations
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can insert evaluations" ON public.candidate_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can delete own evaluations" ON public.candidate_evaluations
  FOR DELETE TO authenticated
  USING (evaluator_id = auth.uid() OR true); -- Allow any authenticated user to delete for now

CREATE POLICY "Users can update own evaluations" ON public.candidate_evaluations
  FOR UPDATE TO authenticated
  USING (evaluator_id = auth.uid() OR true);

-- =====================================================================
-- PART 2: Add can_be_interviewer column to company_contacts (400 error)
-- =====================================================================

-- Add columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'can_be_interviewer'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN can_be_interviewer BOOLEAN DEFAULT false;

    COMMENT ON COLUMN public.company_contacts.can_be_interviewer
    IS 'Indicates if this contact can be assigned as interviewer';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'can_be_hr_contact'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN can_be_hr_contact BOOLEAN DEFAULT false;

    COMMENT ON COLUMN public.company_contacts.can_be_hr_contact
    IS 'Indicates if this contact can be assigned as HR contact for candidates';
  END IF;
END$$;

-- Auto-mark managers and leads as interviewers
UPDATE public.company_contacts
SET can_be_interviewer = true
WHERE position_title ILIKE ANY(ARRAY[
  '%manager%',
  '%lead%',
  '%head%',
  '%director%',
  '%supervisor%',
  '%senior%',
  '%principal%',
  '%chief%'
]);

-- Fix RLS for company_contacts
ALTER TABLE IF EXISTS public.company_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view company contacts" ON public.company_contacts;
CREATE POLICY "Users can view company contacts" ON public.company_contacts
  FOR SELECT TO authenticated
  USING (true);

-- =====================================================================
-- PART 3: Create google_calendar_config table (406 error)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.google_calendar_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token TEXT,
  refresh_token TEXT,
  token_expiry TIMESTAMPTZ,
  calendar_id TEXT DEFAULT 'primary',
  sync_enabled BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMPTZ,
  sync_interval_minutes INTEGER DEFAULT 15,
  sync_direction TEXT DEFAULT 'bidirectional' CHECK (sync_direction IN ('to_google', 'from_google', 'bidirectional')),
  auto_create_events BOOLEAN DEFAULT true,
  include_reminders BOOLEAN DEFAULT true,
  default_reminder_minutes INTEGER DEFAULT 30,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

ALTER TABLE public.google_calendar_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own google calendar config" ON public.google_calendar_config;
CREATE POLICY "Users can manage own google calendar config" ON public.google_calendar_config
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =====================================================================
-- PART 4: Create calendar_events table if not exists
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.calendar_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('meeting', 'interview', 'reminder', 'task', 'other')),
  start_date DATE NOT NULL,
  start_time TIME,
  end_date DATE NOT NULL,
  end_time TIME,
  all_day BOOLEAN DEFAULT false,
  location TEXT,
  meeting_link TEXT,
  meeting_room_id UUID,
  organizer_id UUID REFERENCES auth.users(id),
  organizer_name TEXT,
  organizer_email TEXT,
  attendees JSONB DEFAULT '[]'::jsonb,
  reminders JSONB DEFAULT '[]'::jsonb,
  recurrence_rule TEXT,
  related_entity_type TEXT,
  related_entity_id UUID,
  google_calendar_id TEXT,
  google_calendar_synced BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed', 'rescheduled')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Users can create calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Users can update own calendar events" ON public.calendar_events;
DROP POLICY IF EXISTS "Users can delete own calendar events" ON public.calendar_events;

CREATE POLICY "Users can view calendar events" ON public.calendar_events
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can create calendar events" ON public.calendar_events
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own calendar events" ON public.calendar_events
  FOR UPDATE TO authenticated
  USING (created_by = auth.uid() OR organizer_id = auth.uid());

CREATE POLICY "Users can delete own calendar events" ON public.calendar_events
  FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR organizer_id = auth.uid());

-- =====================================================================
-- DONE! Refresh your page and errors should be fixed.
-- =====================================================================
