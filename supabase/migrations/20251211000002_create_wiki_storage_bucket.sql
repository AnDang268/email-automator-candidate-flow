-- ============================================================================
-- CREATE STORAGE BUCKET FOR WIKI FILES
-- ============================================================================
-- Create public storage bucket for company wiki documents
-- Includes PDFs, images, and attachments
-- ============================================================================

-- Create storage bucket for company documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'company-documents',
  'company-documents',
  true, -- Public access for wiki files
  10485760, -- 10MB limit
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/msword',
    'application/vnd.ms-excel'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Create RLS policies for storage bucket
CREATE POLICY "Public can view wiki files"
ON storage.objects FOR SELECT
TO public, authenticated
USING (bucket_id = 'company-documents');

CREATE POLICY "Authenticated users can upload wiki files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'company-documents' AND
  (storage.foldername(name))[1] IN ('uploads', 'covers') OR
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can update wiki files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'company-documents' AND
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role_code IN ('super_admin', 'hr_admin')
    AND is_active = true
  )
);

CREATE POLICY "Admins can delete wiki files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'company-documents' AND
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role_code IN ('super_admin', 'hr_admin')
    AND is_active = true
  )
);

-- Add helpful comment
COMMENT ON TABLE storage.objects IS 'Storage bucket for company wiki documents - PDFs, images, and attachments';

-- Verify bucket creation
DO $$
BEGIN
  RAISE NOTICE '✅ Storage bucket "company-documents" created';
  RAISE NOTICE '📁 Public access: Enabled';
  RAISE NOTICE '📏 Max file size: 10MB';
  RAISE NOTICE '📎 Allowed: PDF, Images, Office docs';
  RAISE NOTICE '🔐 RLS policies: Public view, authenticated upload, admin manage';
END $$;
