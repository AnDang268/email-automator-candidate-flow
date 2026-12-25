-- Ensure all 9 Toppion BSC departments exist in public.departments
INSERT INTO public.departments (code, name) VALUES
  ('FINANCE', 'Kế toán'),
  ('PURCHASING', 'Thu mua'),
  ('SALES', 'Kinh doanh'),
  ('WAREHOUSE', 'Kho vận'),
  ('QC', 'Quản lý chất lượng'),
  ('HR', 'Nhân sự'),
  ('MARKETING', 'Marketing'),
  ('DATA', 'Phân tích dữ liệu'),
  ('IT', 'Công nghệ thông tin')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name;
