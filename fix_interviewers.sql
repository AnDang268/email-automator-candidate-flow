-- Fix: Enable all existing interviewers in company_contacts

-- Step 1: Check current status
SELECT
  'Before Update' as status,
  COUNT(*) as total_contacts,
  COUNT(*) FILTER (WHERE can_be_interviewer = true) as can_interview_count,
  COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM company_contacts;

-- Step 2: Update all contacts to enable interviewer capability
-- This will set can_be_interviewer = true for all active contacts
UPDATE company_contacts
SET
  can_be_interviewer = true,
  updated_at = NOW()
WHERE is_active = true;

-- Step 3: Verify after update
SELECT
  'After Update' as status,
  COUNT(*) as total_contacts,
  COUNT(*) FILTER (WHERE can_be_interviewer = true) as can_interview_count,
  COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM company_contacts;

-- Step 4: Show all available interviewers
SELECT
  id,
  employee_code,
  full_name,
  position_title,
  position_code,
  email,
  phone,
  department_id,
  can_be_interviewer,
  is_active
FROM company_contacts
WHERE can_be_interviewer = true
  AND is_active = true
ORDER BY full_name;
