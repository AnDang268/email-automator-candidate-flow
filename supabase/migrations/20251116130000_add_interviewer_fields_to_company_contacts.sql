-- ================================================================
-- MIGRATION: Add interviewer fields to company_contacts
-- ================================================================
-- Purpose: Fix 400 error when querying company_contacts for interviewers
-- Adds: can_be_interviewer, can_be_hr_contact columns
-- Date: 2025-11-16
-- ================================================================

-- 1. ADD can_be_interviewer COLUMN
-- =================================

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

    COMMENT ON COLUMN public.company_contacts.can_be_interviewer IS
      'Whether this contact can be assigned as an interviewer';
  END IF;
END $$;

-- 2. ADD can_be_hr_contact COLUMN
-- =================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'company_contacts'
    AND column_name = 'can_be_hr_contact'
  ) THEN
    ALTER TABLE public.company_contacts
    ADD COLUMN can_be_hr_contact BOOLEAN DEFAULT false;

    COMMENT ON COLUMN public.company_contacts.can_be_hr_contact IS
      'Whether this contact can be assigned as HR contact person';
  END IF;
END $$;

-- 3. CREATE INDEX FOR PERFORMANCE
-- =================================

CREATE INDEX IF NOT EXISTS idx_company_contacts_can_interview
  ON public.company_contacts(can_be_interviewer)
  WHERE can_be_interviewer = true AND is_active = true;

CREATE INDEX IF NOT EXISTS idx_company_contacts_hr_contact
  ON public.company_contacts(can_be_hr_contact)
  WHERE can_be_hr_contact = true AND is_active = true;

-- 4. UPDATE EXISTING CONTACTS (Optional - set some defaults)
-- ===========================================================

-- Mark managers/leads as potential interviewers
UPDATE public.company_contacts
SET can_be_interviewer = true
WHERE is_active = true
  AND position_title ILIKE ANY(ARRAY[
    '%manager%',
    '%lead%',
    '%director%',
    '%head%',
    '%supervisor%',
    '%senior%',
    '%chief%'
  ]);

-- Mark HR contacts
UPDATE public.company_contacts
SET can_be_hr_contact = true
WHERE is_active = true
  AND (
    position_title ILIKE '%hr%'
    OR position_title ILIKE '%human resource%'
    OR position_title ILIKE '%nhân sự%'
    OR department_id IN (
      SELECT id FROM departments WHERE name ILIKE '%hr%' OR name ILIKE '%nhân sự%'
    )
  );

-- 5. VERIFICATION
-- =================

DO $$
DECLARE
  interviewer_count INTEGER;
  hr_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO interviewer_count
  FROM public.company_contacts
  WHERE can_be_interviewer = true AND is_active = true;

  SELECT COUNT(*) INTO hr_count
  FROM public.company_contacts
  WHERE can_be_hr_contact = true AND is_active = true;

  RAISE NOTICE '✅ Migration completed';
  RAISE NOTICE '📊 Potential interviewers: %', interviewer_count;
  RAISE NOTICE '📊 HR contacts: %', hr_count;
END $$;
