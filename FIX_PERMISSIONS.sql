-- Insert mobile_scanner permission if not exists
INSERT INTO public.permissions (code, name, description, level, is_active, metadata, module)
VALUES (
  'mobile_scanner', 
  'Mobile Scanner', 
  'Quyền truy cập ứng dụng quét mã di động', 
  0, 
  true, 
  '{"ui_label": "Mobile Scanner", "ui_order": 20}',
  'mobile_scanner'
)
ON CONFLICT (code) DO UPDATE 
SET is_active = true, metadata = '{"ui_label": "Mobile Scanner", "ui_order": 20}', module = 'mobile_scanner';

-- Ensure bulk_printing exists too (just in case)
INSERT INTO public.permissions (code, name, description, level, is_active, metadata, module)
VALUES (
  'bulk_printing', 
  'Tiện ích in QR', 
  'Quyền truy cập tiện ích in hàng loạt', 
  0, 
  true, 
  '{"ui_label": "Tiện ích in QR", "ui_order": 15}',
  'bulk_printing'
)
ON CONFLICT (code) DO UPDATE 
SET is_active = true, metadata = '{"ui_label": "Tiện ích in QR", "ui_order": 15}', module = 'bulk_printing';
