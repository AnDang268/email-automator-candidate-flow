/**
 * 🔧 QUICK FIX: Add missing columns to company_contacts table
 *
 * Run this script in Supabase SQL Editor to add the columns needed
 * for interviewer management functionality.
 *
 * This adds: employee_code, can_be_interviewer, can_be_hr_contact,
 * can_send_emails, sort_order, department_id
 */

-- Step 1: Add new columns if they don't exist
DO $$
BEGIN
  -- Add employee_code
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'employee_code'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN employee_code VARCHAR(20);
    RAISE NOTICE 'Added employee_code column';
  END IF;

  -- Add can_be_interviewer
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'can_be_interviewer'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN can_be_interviewer BOOLEAN DEFAULT false;
    RAISE NOTICE 'Added can_be_interviewer column';
  END IF;

  -- Add can_be_hr_contact
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'can_be_hr_contact'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN can_be_hr_contact BOOLEAN DEFAULT false;
    RAISE NOTICE 'Added can_be_hr_contact column';
  END IF;

  -- Add can_send_emails
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'can_send_emails'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN can_send_emails BOOLEAN DEFAULT false;
    RAISE NOTICE 'Added can_send_emails column';
  END IF;

  -- Add sort_order
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'sort_order'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN sort_order INTEGER DEFAULT 0;
    RAISE NOTICE 'Added sort_order column';
  END IF;

  -- Add extension
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'extension'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN extension TEXT;
    RAISE NOTICE 'Added extension column';
  END IF;

  -- Add department_id (FK to departments)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'department_id'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN department_id INTEGER;
    RAISE NOTICE 'Added department_id column';

    -- Try to add FK constraint if departments table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
      ALTER TABLE public.company_contacts
      ADD CONSTRAINT company_contacts_department_fk
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL;
      RAISE NOTICE 'Added FK constraint to departments table';
    END IF;
  END IF;
END $$;

-- Step 2: Migrate data from old columns to new columns (if they exist)
-- Copy is_interviewer to can_be_interviewer (only if is_interviewer exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'is_interviewer'
  ) THEN
    UPDATE public.company_contacts
    SET can_be_interviewer = COALESCE(is_interviewer, false)
    WHERE can_be_interviewer IS NULL OR can_be_interviewer = false;
    RAISE NOTICE 'Copied is_interviewer to can_be_interviewer';
  ELSE
    RAISE NOTICE 'is_interviewer column does not exist, skipping migration';
  END IF;
END $$;

-- Generate employee_code from position_code or id (if position_code exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'position_code'
  ) THEN
    UPDATE public.company_contacts
    SET employee_code = COALESCE(
      employee_code,
      position_code,
      'EMP_' || SUBSTRING(id::text, 1, 8)
    )
    WHERE employee_code IS NULL;
    RAISE NOTICE 'Generated employee_code from position_code';
  ELSE
    UPDATE public.company_contacts
    SET employee_code = COALESCE(
      employee_code,
      'EMP_' || SUBSTRING(id::text, 1, 8)
    )
    WHERE employee_code IS NULL;
    RAISE NOTICE 'Generated employee_code from id';
  END IF;
END $$;

-- Map department text to department_id if departments table exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
    UPDATE public.company_contacts cc
    SET department_id = d.id
    FROM departments d
    WHERE cc.department ILIKE d.name AND cc.department_id IS NULL;
    RAISE NOTICE 'Mapped department text to department_id';
  END IF;
END $$;

-- Step 3: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_company_contacts_employee_code
  ON public.company_contacts(employee_code);

CREATE INDEX IF NOT EXISTS idx_company_contacts_can_interview
  ON public.company_contacts(can_be_interviewer)
  WHERE can_be_interviewer = true;

CREATE INDEX IF NOT EXISTS idx_company_contacts_hr_contact
  ON public.company_contacts(can_be_hr_contact)
  WHERE can_be_hr_contact = true;

CREATE INDEX IF NOT EXISTS idx_company_contacts_department_id
  ON public.company_contacts(department_id);

-- Step 4: Verify
SELECT
  'SUCCESS' as status,
  COUNT(*) as total_contacts,
  SUM(CASE WHEN can_be_interviewer = true THEN 1 ELSE 0 END) as interviewers,
  SUM(CASE WHEN employee_code IS NOT NULL THEN 1 ELSE 0 END) as has_code
FROM public.company_contacts;

-- Show schema
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'company_contacts'
ORDER BY ordinal_position;
