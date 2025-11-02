-- =====================================================
-- Fix OCR Instance RLS - Fully Permissive (Emergency Fix)
-- =====================================================
-- Purpose: Allow all authenticated users to manage OCR instances
-- Issue: Previous policy still restricting delete operations
-- Fix: Make fully permissive for authenticated users
-- Date: 2025-11-02
-- Note: This is a permissive policy for testing. Tighten later if needed.
-- =====================================================

BEGIN;

-- Drop ALL existing policies on ocr_instance_configs
DROP POLICY IF EXISTS "Authenticated users can read OCR instance configs" ON public.ocr_instance_configs;
DROP POLICY IF EXISTS "Users can manage their OCR instance configs" ON public.ocr_instance_configs;
DROP POLICY IF EXISTS "Users and admins can manage OCR instance configs" ON public.ocr_instance_configs;

-- Create single permissive policy for all operations
-- This allows all authenticated users to do everything
CREATE POLICY "Authenticated users full access to OCR instances"
  ON public.ocr_instance_configs
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================
DO $$ BEGIN
    RAISE NOTICE '✅ OCR instance RLS policies updated to fully permissive!';
    RAISE NOTICE '📋 Changes:';
    RAISE NOTICE '  - All authenticated users can read/create/update/delete OCR instances';
    RAISE NOTICE '  - Policy: USING (true) WITH CHECK (true)';
    RAISE NOTICE '⚠️  Note: This is permissive for testing. Restrict later if needed.';
END $$;

-- Show current policies
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'ocr_instance_configs';
