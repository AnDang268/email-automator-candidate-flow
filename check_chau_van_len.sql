-- Check full data for "Châu Văn Lên" 
-- Run this in Supabase SQL Editor to see all imported fields

-- 1. Get candidate ID
SELECT 
  id,
  full_name,
  email,
  phone,
  gender,
  address,
  created_at
FROM candidates
WHERE full_name ILIKE '%Châu Văn Lên%' OR full_name ILIKE '%Chau Van Len%'
ORDER BY created_at DESC
LIMIT 1;

-- 2. Get full profile data (use candidate_id from above)
-- Replace 'CANDIDATE_ID_HERE' with actual ID from step 1
SELECT 
  -- Cá nhân
  full_name,
  email,
  phone,
  birthday,
  date_of_birth,
  gender,
  marital_status,
  nationality,
  address,
  city,
  district,
  
  -- LinkedIn & Social
  linkedin_url,
  facebook_url,
  portfolio_url,
  
  -- Nghề nghiệp  
  current_position,
  current_company,
  career_level,
  experience_years,
  years_of_experience,
  job_type,
  salary_expectation_low,
  salary_expectation_high,
  availability_date,
  preferred_location,
  preferred_industries,
  career_objectives,
  
  -- Học vấn
  education,
  education_level,
  major,
  
  -- Kỹ năng (JSONB fields)
  skills,
  language_skills,
  technical_skills,
  soft_skills,
  certs,
  certifications,
  
  -- Kinh nghiệm
  work_history,
  work_experience,
  achievements,
  projects,
  awards,
  
  -- Khác
  cv_summary,
  professional_references,
  hobbies,
  notes,
  raw_text
FROM candidate_profiles
WHERE full_name ILIKE '%Châu Văn Lên%' OR full_name ILIKE '%Chau Van Len%'
ORDER BY created_at DESC
LIMIT 1;

-- 3. Count non-null fields to see how many fields were filled
SELECT 
  COUNT(*) FILTER (WHERE full_name IS NOT NULL) as has_full_name,
  COUNT(*) FILTER (WHERE email IS NOT NULL) as has_email,
  COUNT(*) FILTER (WHERE phone IS NOT NULL) as has_phone,
  COUNT(*) FILTER (WHERE birthday IS NOT NULL) as has_birthday,
  COUNT(*) FILTER (WHERE gender IS NOT NULL) as has_gender,
  COUNT(*) FILTER (WHERE marital_status IS NOT NULL) as has_marital_status,
  COUNT(*) FILTER (WHERE nationality IS NOT NULL) as has_nationality,
  COUNT(*) FILTER (WHERE current_position IS NOT NULL) as has_position,
  COUNT(*) FILTER (WHERE current_company IS NOT NULL) as has_company,
  COUNT(*) FILTER (WHERE career_level IS NOT NULL) as has_career_level,
  COUNT(*) FILTER (WHERE experience_years IS NOT NULL) as has_experience,
  COUNT(*) FILTER (WHERE education IS NOT NULL) as has_education,
  COUNT(*) FILTER (WHERE education_level IS NOT NULL) as has_education_level,
  COUNT(*) FILTER (WHERE skills IS NOT NULL) as has_skills,
  COUNT(*) FILTER (WHERE certs IS NOT NULL) as has_certs,
  COUNT(*) FILTER (WHERE work_history IS NOT NULL) as has_work_history,
  COUNT(*) FILTER (WHERE language_skills IS NOT NULL) as has_language_skills,
  COUNT(*) FILTER (WHERE career_objectives IS NOT NULL) as has_objectives
FROM candidate_profiles
WHERE full_name ILIKE '%Châu Văn Lên%' OR full_name ILIKE '%Chau Van Len%';
