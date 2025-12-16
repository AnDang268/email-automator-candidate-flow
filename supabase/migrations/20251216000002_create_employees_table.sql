-- =============================================================================
-- Migration: Create employees table (separate from profiles/auth)
-- Purpose: Proper separation of HR employee data from auth user accounts
-- =============================================================================

-- Step 1: Create employees table
CREATE TABLE IF NOT EXISTS public.employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Core employee info
    employee_code TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,

    -- Job info
    position TEXT,
    department TEXT,
    team TEXT,
    office_location TEXT,
    hire_date DATE,
    employment_status TEXT DEFAULT 'ACTIVE',

    -- Relationships
    source TEXT DEFAULT 'MANUAL', -- 'IMPORT', 'MANUAL', 'FROM_CANDIDATE'
    candidate_id UUID, -- Link to candidates table (FK added later if table exists)
    user_id UUID, -- Link to profiles table (FK added later)

    -- Metadata
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID,

    -- Constraints
    CONSTRAINT valid_employment_status CHECK (
        employment_status IN ('ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED')
    ),
    CONSTRAINT valid_source CHECK (
        source IN ('IMPORT', 'MANUAL', 'FROM_CANDIDATE')
    )
);

-- Step 2: Add employee_id column to profiles table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'profiles' AND column_name = 'employee_id'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN employee_id UUID;
        RAISE NOTICE 'Added employee_id column to profiles table';
    END IF;
END $$;

-- Step 2a: Add foreign key constraints (safe - will skip if tables don't exist)
DO $$
BEGIN
    -- Add FK from employees.candidate_id to candidates.id (if candidates table exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'candidates') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE constraint_name = 'fk_employees_candidate_id'
        ) THEN
            ALTER TABLE public.employees
            ADD CONSTRAINT fk_employees_candidate_id
            FOREIGN KEY (candidate_id) REFERENCES public.candidates(id) ON DELETE SET NULL;
            RAISE NOTICE 'Added FK: employees.candidate_id -> candidates.id';
        END IF;
    END IF;

    -- Add FK from employees.user_id to profiles.id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_employees_user_id'
    ) THEN
        ALTER TABLE public.employees
        ADD CONSTRAINT fk_employees_user_id
        FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
        RAISE NOTICE 'Added FK: employees.user_id -> profiles.id';
    END IF;

    -- Add FK from profiles.employee_id to employees.id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_profiles_employee_id'
    ) THEN
        ALTER TABLE public.profiles
        ADD CONSTRAINT fk_profiles_employee_id
        FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;
        RAISE NOTICE 'Added FK: profiles.employee_id -> employees.id';
    END IF;
END $$;

-- Step 3: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_employees_employee_code ON public.employees(employee_code);
CREATE INDEX IF NOT EXISTS idx_employees_email ON public.employees(email);
CREATE INDEX IF NOT EXISTS idx_employees_department ON public.employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_employment_status ON public.employees(employment_status);
CREATE INDEX IF NOT EXISTS idx_employees_candidate_id ON public.employees(candidate_id);
CREATE INDEX IF NOT EXISTS idx_employees_user_id ON public.employees(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_employee_id ON public.profiles(employee_id);

-- Step 4: Add comments
COMMENT ON TABLE public.employees IS 'Employee master data (HR information) - separate from auth users';
COMMENT ON COLUMN public.employees.source IS 'How the employee was created: IMPORT (CSV), MANUAL (form), FROM_CANDIDATE (converted from candidate)';
COMMENT ON COLUMN public.employees.candidate_id IS 'Link to original candidate if employee was created from accepted candidate';
COMMENT ON COLUMN public.employees.user_id IS 'Link to auth user account if employee has login access';
COMMENT ON COLUMN public.profiles.employee_id IS 'Link to employee record if user is an employee';

-- Step 5: Enable RLS
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- Step 6: Create RLS policies for employees table
DO $$
BEGIN
    -- Allow authenticated users to read employees
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'employees' AND policyname = 'employees_select_authenticated') THEN
        CREATE POLICY "employees_select_authenticated"
        ON public.employees FOR SELECT
        TO authenticated
        USING (true);
    END IF;

    -- Allow authenticated users to insert employees
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'employees' AND policyname = 'employees_insert_authenticated') THEN
        CREATE POLICY "employees_insert_authenticated"
        ON public.employees FOR INSERT
        TO authenticated
        WITH CHECK (true);
    END IF;

    -- Allow authenticated users to update employees
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'employees' AND policyname = 'employees_update_authenticated') THEN
        CREATE POLICY "employees_update_authenticated"
        ON public.employees FOR UPDATE
        TO authenticated
        USING (true)
        WITH CHECK (true);
    END IF;

    -- Allow authenticated users to delete employees
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'employees' AND policyname = 'employees_delete_authenticated') THEN
        CREATE POLICY "employees_delete_authenticated"
        ON public.employees FOR DELETE
        TO authenticated
        USING (true);
    END IF;
END $$;

-- Step 7: Create updated_at trigger
CREATE OR REPLACE FUNCTION public.update_employees_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_employees_updated_at ON public.employees;
CREATE TRIGGER trigger_employees_updated_at
    BEFORE UPDATE ON public.employees
    FOR EACH ROW
    EXECUTE FUNCTION public.update_employees_updated_at();

-- Final notice
DO $$
BEGIN
    RAISE NOTICE '✅ Employees table created successfully with proper relationships';
END $$;
