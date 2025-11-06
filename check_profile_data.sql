-- Check candidate profile data for the candidate in logs
SELECT 
  cp.id,
  cp.candidate_id,
  c.full_name,
  cp.birthday,
  cp.nationality,
  cp.gender,
  cp.phone_number,
  cp.current_address,
  cp.experience_years,
  cp.career_objectives,
  CASE 
    WHEN cp.education IS NULL THEN 'NULL'
    WHEN cp.education::text = '[]' THEN 'EMPTY ARRAY'
    WHEN cp.education::text = '{}' THEN 'EMPTY OBJECT'
    ELSE 'HAS DATA: ' || LEFT(cp.education::text, 100)
  END as education_status,
  CASE 
    WHEN cp.certifications IS NULL THEN 'NULL'
    WHEN cp.certifications::text = '[]' THEN 'EMPTY ARRAY'
    WHEN cp.certifications::text = '{}' THEN 'EMPTY OBJECT'
    ELSE 'HAS DATA: ' || LEFT(cp.certifications::text, 100)
  END as certifications_status,
  CASE 
    WHEN cp.language_skills IS NULL THEN 'NULL'
    WHEN cp.language_skills::text = '[]' THEN 'EMPTY ARRAY'
    WHEN cp.language_skills::text = '{}' THEN 'EMPTY OBJECT'
    ELSE 'HAS DATA: ' || LEFT(cp.language_skills::text, 100)
  END as language_skills_status
FROM candidate_profiles cp
LEFT JOIN candidates c ON c.id = cp.candidate_id
WHERE cp.candidate_id IN (
  '438b088d-40c5-47cc-b96d-f31a3a5fb208',
  '822649cc-98dc-4087-831d-b55e34102d9c'
)
ORDER BY cp.created_at DESC;
