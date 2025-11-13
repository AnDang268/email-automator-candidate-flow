-- Update company_contacts table to match the correct schema
-- This migration aligns the table structure with the application requirements

-- Add new columns if they don't exist
ALTER TABLE public.company_contacts
  ADD COLUMN IF NOT EXISTS employee_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS can_be_hr_contact BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_be_interviewer BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_send_emails BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS extension TEXT;

-- Migrate data from old columns to new columns
UPDATE public.company_contacts
SET can_be_interviewer = is_interviewer
WHERE is_interviewer IS NOT NULL AND can_be_interviewer IS NULL;

-- Create employee_code from position_code if not exists
UPDATE public.company_contacts
SET employee_code = COALESCE(employee_code, position_code, 'EMP_' || SUBSTRING(id::text, 1, 8))
WHERE employee_code IS NULL;

-- Make employee_code NOT NULL and add unique constraint
ALTER TABLE public.company_contacts
  ALTER COLUMN employee_code SET NOT NULL;

-- Add unique constraint on employee_code if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'company_contacts_employee_code_key'
    ) THEN
        ALTER TABLE public.company_contacts
          ADD CONSTRAINT company_contacts_employee_code_key UNIQUE (employee_code);
    END IF;
END $$;

-- Add department_id if not exists (keep department for backward compatibility)
ALTER TABLE public.company_contacts
  ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id);

-- Try to map department text to department_id if departments table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
        UPDATE public.company_contacts cc
        SET department_id = d.id
        FROM departments d
        WHERE cc.department = d.name AND cc.department_id IS NULL;
    END IF;
END $$;

-- Update indexes
DROP INDEX IF EXISTS idx_company_contacts_position_code;
CREATE INDEX IF NOT EXISTS idx_company_contacts_employee_code ON public.company_contacts(employee_code);
CREATE INDEX IF NOT EXISTS idx_company_contacts_hr_contact ON public.company_contacts(can_be_hr_contact) WHERE can_be_hr_contact = true;
CREATE INDEX IF NOT EXISTS idx_company_contacts_interviewer ON public.company_contacts(can_be_interviewer) WHERE can_be_interviewer = true;
CREATE INDEX IF NOT EXISTS idx_company_contacts_department ON public.company_contacts(department_id);

-- Keep the old column for backward compatibility but mark as deprecated
COMMENT ON COLUMN public.company_contacts.is_interviewer IS 'DEPRECATED: Use can_be_interviewer instead';
COMMENT ON COLUMN public.company_contacts.department IS 'DEPRECATED: Use department_id instead';

-- Update RLS policies if needed (keep existing ones)
-- The existing policies should work fine

-- Log migration
DO $$
BEGIN
    RAISE NOTICE 'company_contacts schema updated successfully';
END $$;
