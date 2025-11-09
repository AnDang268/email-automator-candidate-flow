-- Add position data to TalentPool candidates for testing
-- Run this in Supabase SQL editor or database client

-- Update first two candidates with 'NV Công nghệ'
UPDATE public.candidates 
SET position = 'NV Công nghệ'
WHERE id IN (
  SELECT c.id 
  FROM public.candidates c 
  LEFT JOIN public.applications a ON c.id = a.candidate_id 
  WHERE a.candidate_id IS NULL 
  ORDER BY c.created_at DESC
  LIMIT 2
);

-- Update third candidate with 'Marketing Manager'  
UPDATE public.candidates 
SET position = 'Marketing Manager'
WHERE id IN (
  SELECT c.id 
  FROM public.candidates c 
  LEFT JOIN public.applications a ON c.id = a.candidate_id 
  WHERE a.candidate_id IS NULL 
  AND c.position IS NULL
  ORDER BY c.created_at DESC
  LIMIT 1
);

-- Update fourth candidate with 'Sales Executive'
UPDATE public.candidates 
SET position = 'Sales Executive'
WHERE id IN (
  SELECT c.id 
  FROM public.candidates c 
  LEFT JOIN public.applications a ON c.id = a.candidate_id 
  WHERE a.candidate_id IS NULL 
  AND c.position IS NULL
  ORDER BY c.created_at DESC
  LIMIT 1
);

-- Verify the results
SELECT 
  c.full_name, 
  c.position,
  CASE 
    WHEN a.candidate_id IS NOT NULL THEN 'Has Application'
    ELSE 'TalentPool'
  END as status
FROM public.candidates c
LEFT JOIN public.applications a ON c.id = a.candidate_id
ORDER BY c.created_at DESC;