-- Ensure RLS is enabled on profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Check if we need to fix any RLS on other tables
ALTER TABLE public.candidate_profiles ENABLE ROW LEVEL SECURITY;