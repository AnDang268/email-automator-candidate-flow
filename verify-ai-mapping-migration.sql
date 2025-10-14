-- ============================================
-- VERIFICATION QUERIES - AI MAPPING MIGRATION
-- ============================================
-- Chạy các query này trong Supabase SQL Editor để kiểm tra

-- 1. ✅ Kiểm tra table ai_mapping_config đã tạo chưa
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'ai_mapping_config';

-- Kết quả mong đợi: 1 row với table_name = 'ai_mapping_config'

-- 2. ✅ Kiểm tra cấu trúc table
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'ai_mapping_config'
ORDER BY ordinal_position;

-- Kết quả mong đợi: ~20 columns

-- 3. ✅ Kiểm tra default config đã insert chưa
SELECT 
  config_name,
  enabled,
  total_mappings,
  successful_mappings,
  failed_mappings,
  avg_confidence_score,
  created_at
FROM public.ai_mapping_config;

-- Kết quả mong đợi: 1 row với config_name = 'default_cv_import_mapping', enabled = true

-- 4. ✅ Kiểm tra field mappings (20 fields)
SELECT 
  config_name,
  (SELECT count(*) FROM jsonb_object_keys(field_mappings->'candidates')) as candidates_fields,
  (SELECT count(*) FROM jsonb_object_keys(field_mappings->'candidate_profiles')) as profiles_fields
FROM public.ai_mapping_config;

-- Kết quả mong đợi: candidates_fields = 6, profiles_fields = 14

-- 5. ✅ Xem chi tiết candidates fields
SELECT 
  config_name,
  jsonb_object_keys(field_mappings->'candidates') as field_name
FROM public.ai_mapping_config;

-- Kết quả mong đợi: 6 rows (email, phone, full_name, date_of_birth, address, gender)

-- 6. ✅ Xem chi tiết candidate_profiles fields
SELECT 
  config_name,
  jsonb_object_keys(field_mappings->'candidate_profiles') as field_name
FROM public.ai_mapping_config;

-- Kết quả mong đợi: 14 rows (current_position, current_company, etc.)

-- 7. ✅ Kiểm tra functions đã tạo chưa
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name IN (
    'update_ai_mapping_stats',
    'get_active_ai_mapping_config',
    'update_ai_mapping_config_updated_at'
  );

-- Kết quả mong đợi: 3 functions

-- 8. ✅ Test function get_active_ai_mapping_config
SELECT 
  id,
  config_name,
  enabled
FROM get_active_ai_mapping_config();

-- Kết quả mong đợi: Returns active config

-- 9. ✅ Kiểm tra RLS policies
SELECT 
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE tablename = 'ai_mapping_config'
  AND schemaname = 'public';

-- Kết quả mong đợi: 2 policies

-- 10. ✅ Kiểm tra indexes
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'ai_mapping_config'
  AND schemaname = 'public';

-- Kết quả mong đợi: 3 indexes (1 primary key + 2 custom)

-- ============================================
-- TEST UPDATE STATS FUNCTION
-- ============================================

-- Test update statistics
SELECT update_ai_mapping_stats(
  'default_cv_import_mapping',
  true,  -- success
  0.95,  -- confidence 95%
  3000   -- 3000ms processing time
);

-- Check updated stats
SELECT 
  config_name,
  total_mappings,
  successful_mappings,
  failed_mappings,
  avg_confidence_score,
  last_used_at
FROM public.ai_mapping_config;

-- Kết quả mong đợi: total_mappings = 1, successful_mappings = 1, avg_confidence_score = 0.9500

-- ============================================
-- 🎉 NẾU TẤT CẢ QUERIES TRÊN CHẠY THÀNH CÔNG
-- THÌ MIGRATION ĐÃ HOÀN THÀNH!
-- ============================================
