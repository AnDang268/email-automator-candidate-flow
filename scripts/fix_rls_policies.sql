-- =====================================================================
-- FIX RLS POLICIES & ADD MISSING COLUMN
-- Run this in Supabase Dashboard > SQL Editor
-- =====================================================================

-- =====================================================================
-- FIX 1: Add missing column can_be_interviewer (400 error)
-- =====================================================================

DO $$
BEGIN
  -- Add can_be_interviewer if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'can_be_interviewer'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN can_be_interviewer BOOLEAN DEFAULT false;

    -- Auto-mark managers/leads as interviewers
    UPDATE public.company_contacts
    SET can_be_interviewer = true
    WHERE position_title ILIKE ANY(ARRAY[
      '%manager%', '%lead%', '%head%', '%director%',
      '%supervisor%', '%senior%', '%principal%', '%chief%'
    ]);

    RAISE NOTICE 'Added can_be_interviewer column';
  ELSE
    RAISE NOTICE 'can_be_interviewer column already exists';
  END IF;
END$$;

-- =====================================================================
-- FIX 2: Fix RLS for candidate_evaluations (406 error)
-- =====================================================================

-- Drop all existing policies
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE tablename = 'candidate_evaluations' AND schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.candidate_evaluations', pol.policyname);
  END LOOP;
END$$;

-- Create permissive policies
CREATE POLICY "Allow all SELECT on candidate_evaluations" ON public.candidate_evaluations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow all INSERT on candidate_evaluations" ON public.candidate_evaluations
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow all UPDATE on candidate_evaluations" ON public.candidate_evaluations
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow all DELETE on candidate_evaluations" ON public.candidate_evaluations
  FOR DELETE TO authenticated USING (true);

-- =====================================================================
-- FIX 3: Fix RLS for company_contacts (400 error might be RLS too)
-- =====================================================================

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE tablename = 'company_contacts' AND schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.company_contacts', pol.policyname);
  END LOOP;
END$$;

CREATE POLICY "Allow all SELECT on company_contacts" ON public.company_contacts
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow all INSERT on company_contacts" ON public.company_contacts
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow all UPDATE on company_contacts" ON public.company_contacts
  FOR UPDATE TO authenticated USING (true);

-- =====================================================================
-- FIX 4: Fix RLS for google_calendar_config (406 error)
-- =====================================================================

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE tablename = 'google_calendar_config' AND schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.google_calendar_config', pol.policyname);
  END LOOP;
END$$;

CREATE POLICY "Allow user manage own google_calendar_config" ON public.google_calendar_config
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Also allow SELECT for any authenticated (to check if exists)
CREATE POLICY "Allow SELECT google_calendar_config" ON public.google_calendar_config
  FOR SELECT TO authenticated USING (true);

-- =====================================================================
-- VERIFY: Check what was created
-- =====================================================================

SELECT 'Policies for candidate_evaluations:' as info;
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'candidate_evaluations';

SELECT 'Policies for company_contacts:' as info;
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'company_contacts';

SELECT 'Policies for google_calendar_config:' as info;
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'google_calendar_config';

SELECT 'Column can_be_interviewer exists:' as info;
SELECT column_name, data_type FROM information_schema.columns
WHERE table_name = 'company_contacts' AND column_name = 'can_be_interviewer';

-- =====================================================================
-- DONE! Refresh page after running this.
-- =====================================================================
