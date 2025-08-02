-- ============================================================================
-- CLEANUP TEST DATA SCRIPT
-- ============================================================================
-- Run this in Supabase SQL Editor to remove test candidates before importing real CVs

-- Delete test candidates and related data
-- This will cascade delete related profiles, applications, documents

-- Delete test candidates with specific patterns
DELETE FROM public.candidates 
WHERE 
  -- Test email patterns
  email LIKE '%@example.com' OR
  email LIKE 'unknown.%@example.com' OR
  email LIKE 'test_%@example.com' OR
  
  -- Test names patterns
  full_name LIKE '%Unknown Name%' OR
  full_name LIKE '%Test%' OR
  
  -- Test sources
  source IN ('pdf_fallback', 'enhanced_import') OR
  
  -- Specific test candidates
  full_name IN ('CHAU VAN LEN AC', 'TRAN LAM MINH QUYEN', 'Han Thi Thuy Trang AC', 'Nguyen Thi Nhu Ai AC');

-- Delete orphaned documents from test imports
DELETE FROM public.documents 
WHERE 
  candidate_id IS NULL OR
  file_name LIKE '%test%' OR
  file_name LIKE '%Test%' OR
  processing_status = 'failed';

-- Delete orphaned candidate profiles (if any)
DELETE FROM public.candidate_profiles 
WHERE candidate_id NOT IN (SELECT id FROM public.candidates);

-- Reset any test applications
DELETE FROM public.applications 
WHERE candidate_id NOT IN (SELECT id FROM public.candidates);

-- Optional: Reset sequences if needed
-- SELECT setval('candidates_id_seq', 1, false);

-- Show remaining candidates after cleanup
SELECT 
  id,
  full_name,
  email,
  source,
  created_at
FROM public.candidates 
ORDER BY created_at DESC
LIMIT 10; 