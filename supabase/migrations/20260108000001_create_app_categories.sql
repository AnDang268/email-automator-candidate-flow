-- Create app_categories generic table
CREATE TABLE IF NOT EXISTS app_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'ASSET', 'CONTRACT', 'MAINTENANCE', 'NETWORK', etc.
  icon TEXT,
  color TEXT,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(type, code)
);

-- Enable RLS
ALTER TABLE app_categories ENABLE ROW LEVEL SECURITY;

-- Create policies
DROP POLICY IF EXISTS "Enable read access for all users" ON app_categories;
CREATE POLICY "Enable read access for all users" ON app_categories
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON app_categories;
CREATE POLICY "Enable insert for authenticated users only" ON app_categories
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for authenticated users only" ON app_categories;
CREATE POLICY "Enable update for authenticated users only" ON app_categories
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Insert ASSET categories
INSERT INTO app_categories (code, name, type, icon, sort_order) VALUES
('COMPUTER', 'Computer', 'ASSET', '💻', 10),
('SERVER', 'Server', 'ASSET', '🖥️', 20),
('MOBILE', 'Mobile Device', 'ASSET', '📱', 30),
('PRINTER', 'Printer', 'ASSET', '🖨️', 40),
('CAMERA', 'Camera', 'ASSET', '📷', 50),
('MEETING_EQUIPMENT', 'Meeting Equipment', 'ASSET', '📽️', 60),
('SOFTWARE', 'Software', 'ASSET', '💿', 70),
('CABLE', 'Cable', 'ASSET', '🔌', 80),
('ACCESSORY', 'Accessory', 'ASSET', '⌨️', 90),
('OTHER', 'Other', 'ASSET', '📦', 100)
ON CONFLICT (type, code) DO UPDATE SET
    name = EXCLUDED.name,
    icon = EXCLUDED.icon;

-- Insert CONTRACT categories (Migration from default list)
INSERT INTO app_categories (code, name, type, icon, color, sort_order) VALUES
('PURCHASE', 'Mua sắm', 'CONTRACT', '🛒', 'bg-blue-100 text-blue-800', 10),
('SERVICE', 'Dịch vụ', 'CONTRACT', '🔧', 'bg-green-100 text-green-800', 20),
('MAINTENANCE', 'Bảo trì', 'CONTRACT', '⚡', 'bg-yellow-100 text-yellow-800', 30),
('LEASE', 'Thuê', 'CONTRACT', '🏠', 'bg-purple-100 text-purple-800', 40),
('SUPPORT', 'Hỗ trợ', 'CONTRACT', '🎧', 'bg-indigo-100 text-indigo-800', 50),
('OTHER', 'Khác', 'CONTRACT', '📁', 'bg-gray-100 text-gray-800', 60)
ON CONFLICT (type, code) DO UPDATE SET
    name = EXCLUDED.name,
    icon = EXCLUDED.icon,
    color = EXCLUDED.color;

-- Insert MAINTENANCE types (from AssetMaintenanceDialog)
INSERT INTO app_categories (code, name, type, color, sort_order) VALUES
('WARRANTY', 'Bảo hành', 'MAINTENANCE', 'bg-purple-100 text-purple-800', 10),
('REPAIR', 'Sửa chữa', 'MAINTENANCE', 'bg-red-100 text-red-800', 20),
('MAINTENANCE', 'Bảo trì định kỳ', 'MAINTENANCE', 'bg-blue-100 text-blue-800', 30),
('UPGRADE', 'Nâng cấp', 'MAINTENANCE', 'bg-green-100 text-green-800', 40),
('INSPECTION', 'Kiểm kê / Kiểm tra', 'MAINTENANCE', 'bg-gray-100 text-gray-800', 50),
('DISPOSAL', 'Hủy / Thanh lý', 'MAINTENANCE', 'bg-gray-800 text-white', 60),
('LIQUIDATION', 'Thanh lý (Bán)', 'MAINTENANCE', 'bg-yellow-100 text-yellow-800', 70),
('LOST', 'Báo mất', 'MAINTENANCE', 'bg-orange-100 text-orange-800', 80),
('OTHER', 'Khác', 'MAINTENANCE', 'bg-gray-100 text-gray-800', 90)
ON CONFLICT (type, code) DO UPDATE SET
    name = EXCLUDED.name,
    color = EXCLUDED.color;

-- Insert NETWORK categories (Placeholder for now, based on user request)
INSERT INTO app_categories (code, name, type, icon, sort_order) VALUES
('INTERNET', 'Internet', 'NETWORK', '🌐', 10),
('WIFI', 'Wifi', 'NETWORK', '📶', 20),
('LAN', 'LAN', 'NETWORK', '🔌', 30),
('VPN', 'VPN', 'NETWORK', '🔒', 40),
('OTHER', 'Other', 'NETWORK', '📦', 50)
ON CONFLICT (type, code) DO NOTHING;
