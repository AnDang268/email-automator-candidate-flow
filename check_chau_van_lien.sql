-- Check full data for Châu Văn Liên
-- Run this in Supabase SQL Editor to see what's missing

-- 1. Check candidate basic info
SELECT 
  id,
  full_name,
  email,
  phone,
  gender,
  address,
  linkedin_url,
  source,
  created_at
FROM candidates
WHERE full_name ILIKE '%Châu Văn Liên%' OR full_name ILIKE '%Chau Van Lien%'
ORDER BY created_at DESC
LIMIT 1;

-- 2. Check candidate_profile data (copy the id from above and replace below)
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
  
  -- Nghề nghiệp
  current_position,
  current_company,
  career_level,
  experience_years,
  years_of_experience,
  job_type,
  salary_expectation_low,
  salary_expectation_high,
  preferred_location,
  preferred_industries,
  career_objectives,
  
  -- Học vấn
  education,
  education_level,
  major,
  
  -- Kỹ năng
  skills,
  language_skills,
  technical_skills,
  soft_skills,
  certs,
  
  -- Kinh nghiệm
  work_history,
  work_experience,
  projects,
  achievements,
  
  -- Khác
  cv_summary,
  linkedin_url,
  facebook_url,
  portfolio_url,
  hobbies
FROM candidate_profiles
WHERE candidate_id = (
  SELECT id FROM candidates 
  WHERE full_name ILIKE '%Châu Văn Liên%' OR full_name ILIKE '%Chau Van Lien%'
  ORDER BY created_at DESC 
  LIMIT 1
);

-- 3. Check what AI extracted (from console logs if available)
-- Compare with what's stored in DB to see what's missing
