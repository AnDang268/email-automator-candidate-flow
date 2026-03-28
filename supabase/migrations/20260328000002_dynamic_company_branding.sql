-- 🏢 DYNAMIC COMPANY BRANDING MIGRATION
-- Thêm các cột phục vụ branding và template động

-- 1. Add new columns to company_info
ALTER TABLE public.company_info 
ADD COLUMN IF NOT EXISTS code TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS doc_prefix TEXT,
ADD COLUMN IF NOT EXISTS color_theme TEXT,
ADD COLUMN IF NOT EXISTS is_default BOOLEAN DEFAULT false;

-- 2. Seed existing data for KTT and TFLEX
-- Cập nhật KTT (đã có record từ createCompanyInfoTable utility)
UPDATE public.company_info 
SET 
  code = 'KTT',
  doc_prefix = 'KTT-P.NSHC-QT01-F06',
  color_theme = '#000000',
  is_default = true
WHERE company_name LIKE '%KIÊN THÀNH TÍN%';

-- Thêm TFLEX nếu chưa có
INSERT INTO public.company_info (
  company_name, 
  company_full_name, 
  address, 
  code, 
  doc_prefix, 
  color_theme, 
  logo_url, 
  is_active
) 
VALUES (
  'TFLEX', 
  'T-FLEX ENGINEERING CO. LTD', 
  '66 An Dương Vương, Phường An Lạc, Quận Bình Tân, TP.HCM', 
  'TFLEX', 
  'TFX-P.NSHC-QT01-F06', 
  '#4f46e5', 
  '/logo-tflex.png', 
  true
)
ON CONFLICT (code) DO UPDATE 
SET 
  doc_prefix = EXCLUDED.doc_prefix,
  color_theme = EXCLUDED.color_theme,
  logo_url = EXCLUDED.logo_url;

-- 3. Update RLS to allow public access to company_info for signing page
-- Điều này cần thiết để trang ký online (anon) có thể lấy logo và tên công ty
ALTER TABLE public.company_info ENABLE ROW LEVEL SECURITY;

-- Xóa policy cũ nếu có để tránh trùng lặp
DROP POLICY IF EXISTS "Allow public read access to company_info" ON public.company_info;

-- Tạo policy mới
CREATE POLICY "Allow public read access to company_info" 
ON public.company_info FOR SELECT 
TO anon, authenticated
USING (is_active = true);

COMMENT ON TABLE public.company_info IS 'Bảng lưu trữ thông tin công ty và cấu hình branding cho các mẫu in/ký';
