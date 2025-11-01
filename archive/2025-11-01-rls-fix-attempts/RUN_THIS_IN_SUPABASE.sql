-- ═══════════════════════════════════════════════════════════════════════════
-- FIX RLS POLICY FOR AI/OCR CONFIGS
-- ═══════════════════════════════════════════════════════════════════════════
--
-- HOW TO RUN:
-- 1. Open Supabase Dashboard → SQL Editor
-- 2. Copy this ENTIRE file
-- 3. Paste into SQL Editor
-- 4. Click "Run" button
--
-- Expected: ANON users can read AI/OCR configs
-- ═══════════════════════════════════════════════════════════════════════════

-- Drop ALL old anon policies
DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;
DROP POLICY IF EXISTS "Allow anon users to read public and ai configs" ON app_config;
DROP POLICY IF EXISTS "anon_can_read_public_system_ai_ocr" ON app_config;
DROP POLICY IF EXISTS "Anon read public configs" ON app_config;
DROP POLICY IF EXISTS "anon_read_public" ON app_config;
DROP POLICY IF EXISTS "anon_read_all_active_configs" ON app_config;

-- Create ONE comprehensive policy for ANON SELECT
CREATE POLICY "anon_select_active_configs"
  ON app_config
  FOR SELECT
  TO anon
  USING (is_active = true AND category IN ('public', 'system', 'ai', 'ocr'));

-- Show result
SELECT 'Policy created successfully! ANON can now read AI/OCR configs.' as result;
