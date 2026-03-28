-- Comprehensive Fix for Asset Handover Permissions and RLS
-- Run this in the Supabase SQL Editor

-- 1. Ensure all required columns exist in asset_handovers
ALTER TABLE public.asset_handovers ADD COLUMN IF NOT EXISTS is_recall BOOLEAN DEFAULT FALSE;
ALTER TABLE public.asset_handovers ADD COLUMN IF NOT EXISTS recall_reason TEXT;
ALTER TABLE public.asset_handovers ADD COLUMN IF NOT EXISTS recall_date DATE;
ALTER TABLE public.asset_handovers ADD COLUMN IF NOT EXISTS template_type TEXT DEFAULT 'KTT';

-- 2. Grant SELECT permissions on asset_handovers to the public (anon) role
-- This is critical for the signing page to load the record
GRANT SELECT ON public.asset_handovers TO anon;
GRANT SELECT ON public.asset_handovers TO authenticated;

-- 3. Grant SELECT permissions on specific columns of employees (for display on signing page)
GRANT SELECT (id, full_name, department, employee_code, email, phone) ON public.employees TO anon;
GRANT SELECT (id, full_name, department, employee_code, email, phone) ON public.employees TO authenticated;

-- 4. Enable RLS and set policies for asset_handovers
ALTER TABLE public.asset_handovers ENABLE ROW LEVEL SECURITY;

-- Drop existing SELECT policies to avoid conflicts
DROP POLICY IF EXISTS "Enable read access for all users" ON public.asset_handovers;
DROP POLICY IF EXISTS "Allow public read access to handovers by token" ON public.asset_handovers;
DROP POLICY IF EXISTS "Public read access for handovers" ON public.asset_handovers;

-- Create a robust SELECT policy for all users (including anonymous ones)
CREATE POLICY "Public read access for handovers" ON public.asset_handovers
FOR SELECT USING (true);

-- 5. Enable RLS and set policies for employees (if not already handled)
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable public read for specific columns" ON public.employees;

-- Create a policy that allows reading the specific columns we granted above
CREATE POLICY "Enable public read for specific columns" ON public.employees
FOR SELECT USING (true);

-- 6. Final verification: notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
