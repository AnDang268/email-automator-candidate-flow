-- Fix: Query candidate data correctly
-- Problem: candidate_profiles table does NOT have full_name column
-- Solution: Join candidates table to get full_name

-- 1. Get candidate basic info from candidates table
-- Note: candidate_profiles uses candidate_id as PRIMARY KEY (no separate id column)
SELECT 
  c.id,
  c.full_name,
  c.email,
  c.phone,
  c.gender,
  c.address,
  c.created_at,
  cp.candidate_id as has_profile
FROM candidates c
LEFT JOIN candidate_profiles cp ON c.id = cp.candidate_id
WHERE c.full_name ILIKE '%Châu Văn Lên%' OR c.full_name ILIKE '%Chau Van Len%'
ORDER BY c.created_at DESC
LIMIT 1;

-- 2. Get full profile data using candidate_id
-- Replace 'CANDIDATE_ID_HERE' with actual ID from step 1
SELECT 
  c.full_name,
  c.email,
  c.phone,
  c.gender,
  c.address,
  
  -- Profile data from candidate_profiles
  cp.birthday,
  cp.date_of_birth,
  cp.marital_status,
  cp.nationality,
  cp.city,
  cp.district,
  
  -- LinkedIn & Social
  cp.linkedin_url,
  cp.facebook_url,
  cp.portfolio_url,
  
  -- Nghề nghiệp  
  cp.current_position,
  cp.current_company,
  cp.career_level,
  cp.experience_years,
  cp.years_of_experience,
  cp.job_type,
  cp.salary_expectation_low,
  cp.salary_expectation_high,
  cp.availability_date,
  cp.preferred_location,
  cp.preferred_industries,
  cp.career_objectives,
  
  -- Học vấn
  cp.education,
  cp.education_level,
  cp.major,
  
  -- Kỹ năng (JSONB fields)
  cp.skills,
  cp.language_skills,
  cp.technical_skills,
  cp.soft_skills,
  cp.certs,
  cp.certifications,
  
  -- Kinh nghiệm
  cp.work_history,
  cp.work_experience,
  cp.achievements,
  cp.projects,
  cp.awards,
  
  -- Khác
  cp.cv_summary,
  cp.professional_references,
  cp.hobbies,
  cp.notes,
  cp.raw_text,
  
  cp.created_at as profile_created_at
FROM candidates c
LEFT JOIN candidate_profiles cp ON c.id = cp.candidate_id
WHERE c.full_name ILIKE '%Châu Văn Lên%' OR c.full_name ILIKE '%Chau Van Len%'
ORDER BY c.created_at DESC
LIMIT 1;

-- 3. Count non-null profile fields (FIXED)
SELECT 
  COUNT(*) FILTER (WHERE c.full_name IS NOT NULL) as has_full_name,
  COUNT(*) FILTER (WHERE c.email IS NOT NULL) as has_email,
  COUNT(*) FILTER (WHERE c.phone IS NOT NULL) as has_phone,
  COUNT(*) FILTER (WHERE cp.birthday IS NOT NULL) as has_birthday,
  COUNT(*) FILTER (WHERE c.gender IS NOT NULL) as has_gender,
  COUNT(*) FILTER (WHERE cp.marital_status IS NOT NULL) as has_marital_status,
  COUNT(*) FILTER (WHERE cp.nationality IS NOT NULL) as has_nationality,
  COUNT(*) FILTER (WHERE cp.current_position IS NOT NULL) as has_position,
  COUNT(*) FILTER (WHERE cp.current_company IS NOT NULL) as has_company,
  COUNT(*) FILTER (WHERE cp.career_level IS NOT NULL) as has_career_level,
  COUNT(*) FILTER (WHERE cp.experience_years IS NOT NULL) as has_experience,
  COUNT(*) FILTER (WHERE cp.education IS NOT NULL) as has_education,
  COUNT(*) FILTER (WHERE cp.education_level IS NOT NULL) as has_education_level,
  COUNT(*) FILTER (WHERE cp.skills IS NOT NULL) as has_skills,
  COUNT(*) FILTER (WHERE cp.certs IS NOT NULL) as has_certs,
  COUNT(*) FILTER (WHERE cp.work_history IS NOT NULL) as has_work_history,
  COUNT(*) FILTER (WHERE cp.language_skills IS NOT NULL) as has_language_skills,
  COUNT(*) FILTER (WHERE cp.career_objectives IS NOT NULL) as has_objectives
FROM candidates c
LEFT JOIN candidate_profiles cp ON c.id = cp.candidate_id
WHERE c.full_name ILIKE '%Châu Văn Lên%' OR c.full_name ILIKE '%Chau Van Len%';
