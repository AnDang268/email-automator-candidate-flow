-- Create master data tables for gender and location options
-- These tables will store configurable options for the HR system

-- Create gender_options table or add missing columns
CREATE TABLE IF NOT EXISTS gender_options (
    id SERIAL PRIMARY KEY,
    code text NOT NULL UNIQUE,
    label text NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Add missing columns if they don't exist
ALTER TABLE gender_options 
ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- Create location_options table or add missing columns
CREATE TABLE IF NOT EXISTS location_options (
    id SERIAL PRIMARY KEY,
    code text NOT NULL UNIQUE,
    label text NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Add missing columns if they don't exist
ALTER TABLE location_options 
ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- Insert default gender options
INSERT INTO gender_options (code, label, is_active, sort_order) VALUES
    ('male', 'Nam', true, 1),
    ('female', 'Nữ', true, 2),
    ('other', 'Khác', true, 3)
ON CONFLICT (code) DO NOTHING;

-- Insert default location options
INSERT INTO location_options (code, label, is_active, sort_order) VALUES
    ('hanoi', 'Hà Nội', true, 1),
    ('hcm', 'Hồ Chí Minh', true, 2),
    ('danang', 'Đà Nẵng', true, 3),
    ('haiphong', 'Hải Phòng', true, 4),
    ('cantho', 'Cần Thơ', true, 5),
    ('other', 'Khác', true, 99)
ON CONFLICT (code) DO NOTHING;

-- Add RLS policies
ALTER TABLE gender_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_options ENABLE ROW LEVEL SECURITY;

-- Admin users can manage all options
CREATE POLICY "Admin users can manage gender options" ON gender_options
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

CREATE POLICY "Admin users can manage location options" ON location_options
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

-- All authenticated users can read options (for dropdowns)
CREATE POLICY "All users can read gender options" ON gender_options
    FOR SELECT USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "All users can read location options" ON location_options
    FOR SELECT USING (auth.uid() IS NOT NULL AND is_active = true);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_gender_options_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_location_options_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_gender_options_updated_at_trigger
    BEFORE UPDATE ON gender_options
    FOR EACH ROW EXECUTE FUNCTION update_gender_options_updated_at();

CREATE TRIGGER update_location_options_updated_at_trigger
    BEFORE UPDATE ON location_options
    FOR EACH ROW EXECUTE FUNCTION update_location_options_updated_at();

-- Add helpful comments
COMMENT ON TABLE gender_options IS 'Configurable gender options for candidates';
COMMENT ON TABLE location_options IS 'Configurable location options for candidates';

COMMENT ON COLUMN gender_options.code IS 'Unique code for the gender option (male, female, other, etc.)';
COMMENT ON COLUMN gender_options.label IS 'Display label for the gender option';
COMMENT ON COLUMN gender_options.is_active IS 'Whether this option is currently active and available for selection';
COMMENT ON COLUMN gender_options.sort_order IS 'Order in which options should be displayed';

COMMENT ON COLUMN location_options.code IS 'Unique code for the location option (hanoi, hcm, etc.)';
COMMENT ON COLUMN location_options.label IS 'Display label for the location option';
COMMENT ON COLUMN location_options.is_active IS 'Whether this option is currently active and available for selection';
COMMENT ON COLUMN location_options.sort_order IS 'Order in which options should be displayed';