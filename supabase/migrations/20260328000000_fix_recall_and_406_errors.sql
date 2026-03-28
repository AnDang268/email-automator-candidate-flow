-- Migration to fix Asset Recall Protocol and 406 Errors
-- 1. Add missing columns to asset_handovers for recall functionality
ALTER TABLE public.asset_handovers ADD COLUMN IF NOT EXISTS is_recall BOOLEAN DEFAULT FALSE;
ALTER TABLE public.asset_handovers ADD COLUMN IF NOT EXISTS recall_reason TEXT;
ALTER TABLE public.asset_handovers ADD COLUMN IF NOT EXISTS recall_date DATE;

-- 2. Grant SELECT on specific columns of employees table to anon role
-- This is required for the join query in HandoverSigningPage.tsx to work for public users
GRANT SELECT (id, full_name, department, employee_code) ON public.employees TO anon;
GRANT SELECT (id, full_name, department, employee_code) ON public.employees TO authenticated;

-- 3. Ensure RLS on employees allows this selection if enabled
-- Assuming RLS is enabled on employees (check migration 20260314115000)
-- If RLS is enabled, we need a policy. If not, the GRANT above is sufficient for anon.
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'employees' 
        AND rowsecurity = true
    ) THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_policies 
            WHERE tablename = 'employees' 
            AND policyname = 'Enable public read for specific columns'
        ) THEN
            CREATE POLICY "Enable public read for specific columns" ON public.employees
            FOR SELECT USING (true);
        END IF;
    END IF;
END $$;
