-- =====================================================
-- Fix OCR Provider Configs RLS - Fully Permissive
-- =====================================================
-- Purpose: Allow authenticated users to delete OCR provider configs
-- Issue: Current policy restricts to admin only
-- Fix: Make permissive for all authenticated users
-- Date: 2025-11-02
-- =====================================================

BEGIN;

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Authenticated users can read OCR provider configs" ON public.ocr_provider_configs;
DROP POLICY IF EXISTS "Admin users can manage OCR provider configs" ON public.ocr_provider_configs;

-- Create fully permissive policy for all authenticated users
CREATE POLICY "Authenticated users full access to OCR provider configs"
  ON public.ocr_provider_configs
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================
DO $$ BEGIN
    RAISE NOTICE '✅ OCR provider configs RLS policies updated to fully permissive!';
    RAISE NOTICE '📋 Changes:';
    RAISE NOTICE '  - All authenticated users can read/create/update/delete OCR provider configs';
    RAISE NOTICE '  - Policy: USING (true) WITH CHECK (true)';
    RAISE NOTICE '⚠️  Note: This is permissive for testing. Restrict later if needed.';
END $$;

-- Show current policies
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'ocr_provider_configs';
