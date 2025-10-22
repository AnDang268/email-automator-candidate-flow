-- =====================================================
-- FIX RLS: Bật Row Level Security cho bảng network_devices
-- =====================================================
-- Lỗi: Bảng có policies nhưng chưa bật RLS
-- Nguy hiểm: Dữ liệu đang public, ai cũng truy cập được!
-- =====================================================

-- 1. BẬT RLS cho bảng network_devices
ALTER TABLE public.network_devices ENABLE ROW LEVEL SECURITY;

-- 2. Kiểm tra lại trạng thái RLS
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE tablename = 'network_devices'
  AND schemaname = 'public';

-- 3. Kiểm tra các policies đã tồn tại
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'network_devices'
  AND schemaname = 'public'
ORDER BY policyname;

-- =====================================================
-- KẾT QUẢ MONG ĐỢI:
-- =====================================================
-- ✅ RLS Enabled = true
-- ✅ 8 policies hiển thị (Users can create/read/update/delete...)
-- ✅ Database linter không còn báo lỗi
-- =====================================================
