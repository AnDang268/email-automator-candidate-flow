-- TEMPORARY: Disable RLS for testing OCR delete
-- Run in Supabase SQL Editor

-- Disable RLS temporarily
ALTER TABLE ocr_instance_configs DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'ocr_instance_configs';

-- AFTER TESTING, RE-ENABLE WITH:
-- ALTER TABLE ocr_instance_configs ENABLE ROW LEVEL SECURITY;
