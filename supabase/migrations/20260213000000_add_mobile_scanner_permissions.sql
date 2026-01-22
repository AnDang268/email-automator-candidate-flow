
-- Insert mobile_scanner permissions if they don't exist
INSERT INTO permissions (code, name, module, level, path)
VALUES 
  ('mobile_scanner.view', 'Xem Mobile Scanner', 'mobile_scanner', 10, 'mobile_scanner.view'),
  ('mobile_scanner.create', 'Tạo phiếu kiểm kê', 'mobile_scanner', 20, 'mobile_scanner.create'),
  ('mobile_scanner.edit', 'Sửa phiếu kiểm kê', 'mobile_scanner', 30, 'mobile_scanner.edit'),
  ('mobile_scanner.delete', 'Xóa phiếu kiểm kê', 'mobile_scanner', 40, 'mobile_scanner.delete')
ON CONFLICT (code) DO UPDATE 
SET 
  module = EXCLUDED.module,
  path = EXCLUDED.path;
