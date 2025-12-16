-- =============================================================================
-- Migration: Add employee_id and source to company_contacts table
-- Purpose: Link interviewers to employees table and track data source
-- =============================================================================

-- Step 1: Add employee_id column to company_contacts
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'company_contacts' AND column_name = 'employee_id'
    ) THEN
        ALTER TABLE public.company_contacts ADD COLUMN employee_id UUID;
        RAISE NOTICE 'Added employee_id column to company_contacts table';
    END IF;
END $$;

-- Step 2: Add source column to track where the contact came from
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'company_contacts' AND column_name = 'source'
    ) THEN
        ALTER TABLE public.company_contacts ADD COLUMN source TEXT DEFAULT 'MANUAL';
        RAISE NOTICE 'Added source column to company_contacts table';
    END IF;
END $$;

-- Step 3: Add constraint for valid source values
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'valid_company_contact_source'
    ) THEN
        ALTER TABLE public.company_contacts
        ADD CONSTRAINT valid_company_contact_source CHECK (
            source IN ('MANUAL', 'FROM_EMPLOYEE', 'IMPORT')
        );
        RAISE NOTICE 'Added valid_company_contact_source constraint';
    END IF;
END $$;

-- Step 4: Add foreign key from company_contacts.employee_id to employees.id
DO $$
BEGIN
    -- Check if employees table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'employees') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE constraint_name = 'fk_company_contacts_employee_id'
        ) THEN
            ALTER TABLE public.company_contacts
            ADD CONSTRAINT fk_company_contacts_employee_id
            FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;
            RAISE NOTICE 'Added FK: company_contacts.employee_id -> employees.id';
        END IF;
    END IF;
END $$;

-- Step 5: Create index for performance
CREATE INDEX IF NOT EXISTS idx_company_contacts_employee_id
ON public.company_contacts(employee_id);

-- Step 6: Add comments
COMMENT ON COLUMN public.company_contacts.employee_id IS 'Link to employee record if interviewer is an employee';
COMMENT ON COLUMN public.company_contacts.source IS 'How the contact was created: MANUAL (form), FROM_EMPLOYEE (converted from employee), IMPORT (CSV)';

-- Final notice
DO $$
BEGIN
    RAISE NOTICE '✅ company_contacts table updated with employee link';
END $$;
