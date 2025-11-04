-- Check full profile data for the imported candidate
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
  
  -- Nghề nghiệp  
  current_position,
  current_company,
  career_level,
  experience_years,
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
  
  -- Kỹ năng
  skills,
  language_skills,
  technical_skills,
  soft_skills,
  certs,
  
  -- Kinh nghiệm
  work_history,
  work_experience,
  achievements,
  projects,
  awards,
  
  -- Khác
  cv_summary,
  portfolio_url,
  linkedin_url,
  facebook_url,
  professional_references,
  hobbies,
  notes
FROM candidate_profiles
WHERE candidate_id = '45eea3da-c29a-4f86-ac6f-370cf5a6298b';
