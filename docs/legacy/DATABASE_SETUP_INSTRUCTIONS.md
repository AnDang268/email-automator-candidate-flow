# 🗄️ Hướng Dẫn Tạo App Config Table trong Supabase

## 📋 Bước 1: Truy cập Supabase Dashboard

1. Mở trình duyệt và truy cập: https://supabase.com/dashboard
2. Đăng nhập vào tài khoản của bạn
3. Chọn project: **gfsokdunlgahmjdarwaf**
4. Vào mục **SQL Editor** (biểu tượng database ở sidebar trái)

## 📋 Bước 2: Chạy Script Tạo Table

**Chọn 1 trong 2 cách:**

### 🚀 Cách 1: Script Đơn Giản (Khuyên dùng)
Copy toàn bộ nội dung từ file: `supabase/simple_create_table.sql` và paste vào SQL Editor, sau đó click **Run**.

```sql
-- Simple script to create app_config table only
-- Run this first in Supabase Dashboard > SQL Editor

-- Create the app_config table
CREATE TABLE IF NOT EXISTS public.app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(255) NOT NULL UNIQUE,
  value TEXT,
  encrypted_value TEXT,
  description TEXT,
  category VARCHAR(100) DEFAULT 'general',
  data_type VARCHAR(50) DEFAULT 'string',
  is_encrypted BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_app_config_key ON public.app_config(key);
CREATE INDEX IF NOT EXISTS idx_app_config_category ON public.app_config(category);
CREATE INDEX IF NOT EXISTS idx_app_config_public ON public.app_config(is_public) WHERE is_public = true;

-- Enable RLS
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Basic policies
CREATE POLICY "Anyone can read public configs" ON public.app_config
  FOR SELECT USING (is_public = true);

CREATE POLICY "Authenticated users can read all configs" ON public.app_config
  FOR SELECT USING (auth.role() = 'authenticated');

-- Insert some basic UI configs
INSERT INTO public.app_config (key, value, description, category, is_public) VALUES
  ('sidebar.width', '16rem', 'Sidebar width', 'ui', true),
  ('sidebar.cookie_name', 'sidebar:state', 'Sidebar cookie name', 'ui', true),
  ('excel.auto_size_columns', 'true', 'Auto-size Excel columns', 'excel', true)
ON CONFLICT (key) DO NOTHING;

-- Grant permissions
GRANT SELECT ON public.app_config TO authenticated;
GRANT SELECT ON public.app_config TO anon;

-- Success message
SELECT '✅ App config table created successfully!' as status;
SELECT COUNT(*) as total_configs FROM public.app_config;
```

### 🔧 Cách 2: Script Đầy Đủ (Với migration data)
Nếu muốn migrate data từ các table cũ, copy nội dung từ file: `supabase/manual_migration_script.sql`

## 📋 Bước 3: Kiểm Tra Kết Quả

Sau khi chạy script, bạn sẽ thấy:

1. **Thành công**: Thông báo `✅ App config table created successfully!`
2. **Table được tạo**: Vào **Table Editor** sẽ thấy table `app_config`
3. **Data mẫu**: Table sẽ có 3 dòng config mẫu

## 📋 Bước 4: Xác Minh Table

Chạy query này để kiểm tra:

```sql
-- Kiểm tra table đã tạo thành công
SELECT 
  schemaname, 
  tablename, 
  tableowner 
FROM pg_tables 
WHERE tablename = 'app_config';

-- Xem dữ liệu mẫu
SELECT * FROM public.app_config ORDER BY category, key;

-- Xem thống kê
SELECT 
  category, 
  COUNT(*) as total_configs,
  COUNT(CASE WHEN is_public THEN 1 END) as public_configs
FROM public.app_config 
GROUP BY category;
```

## 🔧 Bước 5: (Tùy chọn) Xóa Tables Cũ

**⚠️ CHỈ CHẠY SAU KHI ĐÃ KIỂM TRA TABLE MỚI HOẠT ĐỘNG TỐTL!**

```sql
-- Xóa các table config cũ (nếu có)
DROP TABLE IF EXISTS public.webhook_config CASCADE;
DROP TABLE IF EXISTS public.email_configs CASCADE;

-- Xóa các function cũ
DROP FUNCTION IF EXISTS public.get_active_email_config();
DROP FUNCTION IF EXISTS public.switch_email_config(UUID);
DROP FUNCTION IF EXISTS public.test_smtp_connection(TEXT, INTEGER, TEXT, TEXT, BOOLEAN);
```

## 🎉 Hoàn Thành!

Sau khi chạy xong, bạn sẽ có:

- ✅ Table `app_config` với cấu trúc thống nhất
- ✅ Dữ liệu cấu hình cơ bản cho UI
- ✅ Permissions và security policies
- ✅ Indexes để tối ưu hiệu suất

Ứng dụng bây giờ sẽ có thể sử dụng database configuration thay vì hardcoded values!

---

## 🆘 Nếu Gặp Lỗi

### Lỗi Permission:
```sql
GRANT ALL ON public.app_config TO postgres;
```

### Lỗi RLS Policy:
```sql
ALTER TABLE public.app_config DISABLE ROW LEVEL SECURITY;
-- Chạy lại script
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
```

### Kiểm tra table tồn tại:
```sql
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_name = 'app_config' AND table_schema = 'public';
```