-- Check existing candidates that might conflict with import
-- Run this in Supabase SQL Editor

-- 1. Check if any of the template emails already exist
SELECT 'existing_template_emails' as check_type,
       full_name, email, source, created_at
FROM public.candidates
WHERE email IN (
    'nguyen.van.a@email.com',
    'tran.thi.b@email.com',
    'le.van.c@email.com',
    'pham.thi.d@email.com'
)
ORDER BY created_at DESC;

-- 2. Check total candidate count
SELECT 'total_candidates' as check_type, COUNT(*) as count
FROM public.candidates;

-- 3. Check recent candidates (last 10)
SELECT 'recent_candidates' as check_type,
       full_name, email, source, created_at
FROM public.candidates
ORDER BY created_at DESC
LIMIT 10;