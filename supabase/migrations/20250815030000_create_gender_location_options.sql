-- Create gender_options and location_options tables for master data management

-- Create gender_options table
CREATE TABLE IF NOT EXISTS public.gender_options (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  label VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create location_options table
CREATE TABLE IF NOT EXISTS public.location_options (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  label VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS for both tables
ALTER TABLE public.gender_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_options ENABLE ROW LEVEL SECURITY;

-- Create policies for gender_options
CREATE POLICY "gender_options_select_policy" 
ON public.gender_options 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "gender_options_modify_policy" 
ON public.gender_options 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Create policies for location_options
CREATE POLICY "location_options_select_policy" 
ON public.location_options 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "location_options_modify_policy" 
ON public.location_options 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Insert default gender options
INSERT INTO public.gender_options (code, label, sort_order) VALUES
('male', 'Nam', 1),
('female', 'Nữ', 2),
('other', 'Khác', 3)
ON CONFLICT (code) DO NOTHING;

-- Insert default location options
INSERT INTO public.location_options (code, label, sort_order) VALUES
('hanoi', 'Hà Nội', 1),
('hcm', 'Hồ Chí Minh', 2),
('danang', 'Đà Nẵng', 3),
('haiphong', 'Hải Phòng', 4),
('cantho', 'Cần Thơ', 5),
('nhatrang', 'Nha Trang', 6),
('hue', 'Huế', 7),
('vungtau', 'Vũng Tàu', 8),
('dalat', 'Đà Lạt', 9),
('other', 'Khác', 99)
ON CONFLICT (code) DO NOTHING;

-- Create update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_gender_options_updated_at BEFORE UPDATE ON public.gender_options FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_location_options_updated_at BEFORE UPDATE ON public.location_options FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();