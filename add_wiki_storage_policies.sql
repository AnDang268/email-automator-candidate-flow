-- Add RLS policies for company-documents storage bucket
-- Run this in Supabase SQL Editor after creating the bucket manually

-- Policy 1: Allow public read access to all files in company-documents bucket
DROP POLICY IF EXISTS "Public read access for company-documents" ON storage.objects;
CREATE POLICY "Public read access for company-documents"
ON storage.objects FOR SELECT
USING (bucket_id = 'company-documents');

-- Policy 2: Allow authenticated users to upload files
DROP POLICY IF EXISTS "Authenticated users can upload to company-documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload to company-documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'company-documents' 
  AND auth.role() = 'authenticated'
);

-- Policy 3: Allow authenticated users to update their own files
DROP POLICY IF EXISTS "Authenticated users can update files in company-documents" ON storage.objects;
CREATE POLICY "Authenticated users can update files in company-documents"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'company-documents' 
  AND auth.role() = 'authenticated'
)
WITH CHECK (
  bucket_id = 'company-documents' 
  AND auth.role() = 'authenticated'
);

-- Policy 4: Allow authenticated users to delete files
DROP POLICY IF EXISTS "Authenticated users can delete files in company-documents" ON storage.objects;
CREATE POLICY "Authenticated users can delete files in company-documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'company-documents' 
  AND auth.role() = 'authenticated'
);
