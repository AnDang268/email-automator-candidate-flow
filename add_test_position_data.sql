-- Quick fix: Add position data to existing TalentPool candidates for testing
UPDATE public.candidates 
SET position = 'NV Công nghệ' 
WHERE id IN (
  SELECT c.id 
  FROM candidates c 
  LEFT JOIN applications a ON c.id = a.candidate_id 
  WHERE a.candidate_id IS NULL 
  LIMIT 2
);

UPDATE public.candidates 
SET position = 'Marketing Manager' 
WHERE id IN (
  SELECT c.id 
  FROM candidates c 
  LEFT JOIN applications a ON c.id = a.candidate_id 
  WHERE a.candidate_id IS NULL 
  AND position IS NULL
  LIMIT 1
);

-- Verify the update
SELECT full_name, position, 
       CASE WHEN EXISTS(SELECT 1 FROM applications WHERE candidate_id = candidates.id) 
            THEN 'Has App' ELSE 'TalentPool' END as status
FROM candidates 
ORDER BY created_at DESC;