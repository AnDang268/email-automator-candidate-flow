-- Create asset_categories table
CREATE TABLE IF NOT EXISTS asset_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  icon TEXT, -- Emoji or icon name
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE asset_categories ENABLE ROW LEVEL SECURITY;

-- Create policies
DROP POLICY IF EXISTS "Enable read access for all users" ON asset_categories;
CREATE POLICY "Enable read access for all users" ON asset_categories
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON asset_categories;
CREATE POLICY "Enable insert for authenticated users only" ON asset_categories
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for authenticated users only" ON asset_categories;
CREATE POLICY "Enable update for authenticated users only" ON asset_categories
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Insert default categories with icons
INSERT INTO asset_categories (code, name, icon) VALUES
('COMPUTER', 'Computer', '💻'),
('SERVER', 'Server', '🖥️'),
('MOBILE', 'Mobile Device', '📱'),
('PRINTER', 'Printer', '🖨️'),
('CAMERA', 'Camera', '📷'),
('MEETING_EQUIPMENT', 'Meeting Equipment', '📽️'),
('SOFTWARE', 'Software', '💿'),
('CABLE', 'Cable', '🔌'),
('ACCESSORY', 'Accessory', '⌨️'),
('OTHER', 'Other', '📦')
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    icon = EXCLUDED.icon;
