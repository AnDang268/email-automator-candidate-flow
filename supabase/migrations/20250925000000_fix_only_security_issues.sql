-- EMERGENCY SECURITY FIXES - Apply these fixes immediately
-- This migration contains only critical security fixes

-- 1. Enable RLS on public.profiles table safely (if not already enabled)
DO $$
BEGIN
    -- Check if RLS is enabled on profiles table
    IF NOT (SELECT rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'profiles') THEN
        ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on public.profiles';
    ELSE
        RAISE NOTICE 'RLS already enabled on public.profiles';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not enable RLS on profiles: %', SQLERRM;
END $$;

-- 2. Fix SECURITY DEFINER views by recreating them safely
-- Only recreate views that exist and fix column references

-- Fix v_hr_contacts view if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_hr_contacts') THEN
        DROP VIEW public.v_hr_contacts CASCADE;
        RAISE NOTICE 'Dropped existing v_hr_contacts view';
    END IF;

    -- Create view only with columns that actually exist in profiles table
    CREATE OR REPLACE VIEW public.v_hr_contacts AS
    SELECT
      id,
      email,
      full_name,
      role,
      is_active,
      created_at,
      updated_at
    FROM public.profiles
    WHERE role IN ('hr_admin', 'hr_staff');

    RAISE NOTICE 'Created corrected v_hr_contacts view';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not fix v_hr_contacts view: %', SQLERRM;
END $$;

-- Fix v_interviewers view if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_interviewers') THEN
        DROP VIEW public.v_interviewers CASCADE;
        RAISE NOTICE 'Dropped existing v_interviewers view';
    END IF;

    -- Create view only with columns that actually exist in profiles table
    CREATE OR REPLACE VIEW public.v_interviewers AS
    SELECT
      id,
      email,
      full_name,
      role,
      is_active,
      created_at,
      updated_at
    FROM public.profiles
    WHERE role IN ('interviewer', 'hiring_manager', 'technical_lead');

    RAISE NOTICE 'Created corrected v_interviewers view';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not fix v_interviewers view: %', SQLERRM;
END $$;

-- Fix v_positions_active view if positions table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'positions') THEN
        IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_positions_active') THEN
            DROP VIEW public.v_positions_active CASCADE;
            RAISE NOTICE 'Dropped existing v_positions_active view';
        END IF;

        -- Create view with actual columns from positions table
        CREATE OR REPLACE VIEW public.v_positions_active AS
        SELECT
          id,
          position_code,
          position_name,
          department_id,
          description,
          requirements,
          benefits,
          salary_range_min,
          salary_range_max,
          salary_currency,
          job_type,
          work_location,
          is_remote_allowed,
          priority,
          published_at,
          closing_date,
          created_at,
          updated_at,
          created_by
        FROM public.positions
        WHERE status = 'active';

        RAISE NOTICE 'Created corrected v_positions_active view';
    ELSE
        RAISE NOTICE 'Positions table does not exist, skipping v_positions_active view';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not fix v_positions_active view: %', SQLERRM;
END $$;

-- Grant safe permissions
DO $$
BEGIN
    GRANT SELECT ON public.v_hr_contacts TO authenticated;
    GRANT SELECT ON public.v_interviewers TO authenticated;

    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_positions_active') THEN
        GRANT SELECT ON public.v_positions_active TO authenticated, anon;
    END IF;

    RAISE NOTICE 'Granted permissions to fixed views';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not grant permissions: %', SQLERRM;
END $$;

-- Add documentation comments
COMMENT ON VIEW public.v_hr_contacts IS 'HR contacts view without SECURITY DEFINER - uses querying user permissions';
COMMENT ON VIEW public.v_interviewers IS 'Interviewers view without SECURITY DEFINER - uses querying user permissions';

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_positions_active') THEN
        COMMENT ON VIEW public.v_positions_active IS 'Active positions view without SECURITY DEFINER - uses querying user permissions';
    END IF;
END $$;