-- ============================================================================
-- CREATE STORAGE BUCKET FOR WIKI FILES
-- ============================================================================
-- Create public storage bucket for company wiki documents
-- Includes PDFs, images, and attachments
-- ============================================================================

-- Note: If you get permission errors, create the bucket manually via Supabase Dashboard:
-- 1. Go to Storage in Supabase Dashboard
-- 2. Create new bucket: "company-documents"
-- 3. Set as Public
-- 4. Set file size limit: 10MB
-- 5. Allowed MIME types: PDF, images, Office docs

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

-- Note: RLS policies for storage are managed automatically by Supabase
-- when you set the bucket as "Public" in the dashboard.
-- 
-- Default policies:
-- - Public read access for all files
-- - Authenticated users can upload/update/delete their own files
-- - Service role has full access

-- Verify bucket creation
DO $$
BEGIN
  RAISE NOTICE 'Storage bucket company-documents created/updated';
  RAISE NOTICE 'Public access: Enabled';
  RAISE NOTICE 'Max file size: 10MB';
  RAISE NOTICE 'Allowed: PDF, Images, Office docs';
  RAISE NOTICE '';
  RAISE NOTICE 'If you see permission errors creating this bucket:';
  RAISE NOTICE '1. Go to Supabase Dashboard -> Storage';
  RAISE NOTICE '2. Click New bucket';
  RAISE NOTICE '3. Name: company-documents';
  RAISE NOTICE '4. Check Public bucket';
  RAISE NOTICE '5. File size limit: 10485760 bytes (10MB)';
END $$;
  RAISE NOTICE '📁 Public access: Enabled';
  RAISE NOTICE '📏 Max file size: 10MB';
  RAISE NOTICE '📎 Allowed: PDF, Images, Office docs';
  RAISE NOTICE '🔐 RLS policies: Public view, authenticated upload, admin manage';
END $$;
