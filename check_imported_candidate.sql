-- Check data của candidate vừa import "Châu Văn Liên"
SELECT 
  c.id,
  c.full_name,
  c.email,
  c.phone,
  c.gender,
  c.address,
  c.created_at,
  
  -- Check candidate_profiles
  p.birthday,
  p.date_of_birth,
  p.marital_status,
  p.nationality,
  p.current_position,
  p.current_company,
  p.career_level,
  p.job_type,
  p.experience_years,
  p.salary_expectation_low,
  p.salary_expectation_high,
  p.preferred_location,
  p.preferred_industries,
  p.career_objectives,
  
  -- Education
  p.education,
  p.education_level,
  p.major,
  
  -- Skills (check if JSONB or TEXT)
  pg_typeof(p.skills) as skills_type,
  p.skills::text as skills_preview,
  
  pg_typeof(p.certs) as certs_type,
  p.certs::text as certs_preview,
  
  pg_typeof(p.language_skills) as lang_type,
  p.language_skills::text as lang_preview,
  
  pg_typeof(p.work_history) as work_type,
  SUBSTRING(p.work_history::text, 1, 100) as work_preview
  
FROM candidates c
LEFT JOIN candidate_profiles p ON p.candidate_id = c.id
WHERE c.full_name ILIKE '%Châu Văn Liên%'
   OR c.email ILIKE '%chaulien%'
ORDER BY c.created_at DESC
LIMIT 1;
