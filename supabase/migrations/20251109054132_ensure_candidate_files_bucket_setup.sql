-- Migration: ensure_candidate_files_bucket_setup
-- Purpose: Ensure candidate-files storage bucket exists and has proper RLS policies
-- Tables affected: storage.buckets, storage.objects

-- Step 1: Create candidate-files bucket if not exists
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'candidate-files', 
  'candidate-files', 
  false, 
  10485760, -- 10MB limit
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
ON CONFLICT (id) DO NOTHING;

-- Step 2: Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Step 3: Create RLS policies for candidate-files bucket

-- Policy 1: Allow authenticated users to SELECT (read) files in candidate-files bucket
CREATE POLICY IF NOT EXISTS "Allow authenticated users to read candidate files" ON storage.objects
FOR SELECT 
TO authenticated
USING (bucket_id = 'candidate-files');

-- Policy 2: Allow authenticated users to INSERT (upload) files in candidate-files bucket  
CREATE POLICY IF NOT EXISTS "Allow authenticated users to upload candidate files" ON storage.objects
FOR INSERT 
TO authenticated
WITH CHECK (bucket_id = 'candidate-files');

-- Policy 3: Allow authenticated users to UPDATE files in candidate-files bucket
CREATE POLICY IF NOT EXISTS "Allow authenticated users to update candidate files" ON storage.objects
FOR UPDATE 
TO authenticated
USING (bucket_id = 'candidate-files')
WITH CHECK (bucket_id = 'candidate-files');

-- Policy 4: Allow authenticated users to DELETE files in candidate-files bucket
CREATE POLICY IF NOT EXISTS "Allow authenticated users to delete candidate files" ON storage.objects
FOR DELETE 
TO authenticated
USING (bucket_id = 'candidate-files');

-- Step 4: Grant necessary permissions to authenticated users
GRANT ALL ON storage.objects TO authenticated;
GRANT ALL ON storage.buckets TO authenticated;

-- Verify bucket creation
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'candidate-files') THEN
    RAISE NOTICE 'candidate-files bucket successfully created/verified';
  ELSE
    RAISE EXCEPTION 'Failed to create candidate-files bucket';
  END IF;
END $$;
