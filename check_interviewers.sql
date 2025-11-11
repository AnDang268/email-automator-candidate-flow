-- Check if there are any interviewers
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
LIMIT 10;
