-- Debug: Check interviewer availability

-- 1. Check total company_contacts
SELECT 'Total company_contacts' as check_name, COUNT(*) as count
FROM company_contacts;

-- 2. Check active contacts
SELECT 'Active contacts' as check_name, COUNT(*) as count
FROM company_contacts
WHERE is_active = true;

-- 3. Check contacts with can_be_interviewer flag
SELECT 'Can be interviewer' as check_name, COUNT(*) as count
FROM company_contacts
WHERE can_be_interviewer = true;

-- 4. Check contacts that meet ALL criteria
SELECT 'Available interviewers (all criteria)' as check_name, COUNT(*) as count
FROM company_contacts
WHERE can_be_interviewer = true
  AND is_active = true;

-- 5. Show details of available interviewers
SELECT
  id,
  employee_code,
  full_name,
  position_title,
  position_code,
  email,
  department_id,
  can_be_interviewer,
  is_active
FROM company_contacts
WHERE can_be_interviewer = true
  AND is_active = true
ORDER BY full_name;

-- 6. Check if can_be_interviewer column exists
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'company_contacts'
  AND column_name IN ('can_be_interviewer', 'is_active');
