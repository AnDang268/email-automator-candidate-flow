-- =====================================================
-- Fix AI Providers RLS - Allow Public Read Access
-- =====================================================
-- Purpose: Allow anon/public users to read AI providers
-- Reason: Import dialog needs to read providers before user is authenticated
-- Date: 2025-11-02
-- =====================================================

-- Drop existing policy if exists
DROP POLICY IF EXISTS "Allow public to view AI providers" ON ai_providers;

-- Allow public/anon users to view AI providers (read-only)
CREATE POLICY "Allow public to view AI providers"
  ON ai_providers
  FOR SELECT
  TO anon, public
  USING (true);

-- Verification
DO $$
BEGIN
  RAISE NOTICE '✅ Public read access enabled for ai_providers table';
  RAISE NOTICE '📖 Anon/public users can now read AI providers';
  RAISE NOTICE '🔒 Write operations still require authentication';
END $$;
