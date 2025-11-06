/**
 * 🔧 Create Supabase Storage RLS Policies for CV Storage
 * 
 * IMPORTANT: Run these SQL commands in Supabase Dashboard > SQL Editor
 */

-- 1. Allow authenticated users to read CVs
CREATE POLICY "Authenticated users can view CVs"
ON storage.objects 
FOR SELECT
TO authenticated
USING (bucket_id = 'candidates-cvs');

-- 2. Allow authenticated users to upload their own CVs
CREATE POLICY "Authenticated users can upload CVs"
ON storage.objects 
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'candidates-cvs');

-- 3. Allow authenticated users to update their CVs
CREATE POLICY "Authenticated users can update CVs"
ON storage.objects 
FOR UPDATE
TO authenticated
USING (bucket_id = 'candidates-cvs');

-- 4. Allow service role full access (for admin operations)
CREATE POLICY "Service role full access to CVs"
ON storage.objects 
FOR ALL
TO service_role
USING (bucket_id = 'candidates-cvs')
WITH CHECK (bucket_id = 'candidates-cvs');

-- 5. Enable RLS on storage.objects (if not already enabled)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;