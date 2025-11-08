-- Test data for position filtering
-- Insert some sample candidates with position data for testing

-- Sample candidates with different position scenarios
INSERT INTO public.candidates (id, full_name, email, position, suggested_position) VALUES
(uuid_generate_v4(), 'Nguyen Van A', 'nguyenvana@test.com', 'Marketing Manager', 'Marketing Specialist'),
(uuid_generate_v4(), 'Tran Thi B', 'tranthib@test.com', 'Software Developer', 'Frontend Developer'),
(uuid_generate_v4(), 'Le Van C', 'levanc@test.com', 'Sales Executive', NULL),
(uuid_generate_v4(), 'Pham Minh D', 'phamminhd@test.com', NULL, 'Marketing Coordinator'),
(uuid_generate_v4(), 'Hoang Thi E', 'hoanthe@test.com', NULL, NULL)
ON CONFLICT (email) DO NOTHING;

-- Update existing positions table with sample data
INSERT INTO public.positions (position_code, position_name, is_active) VALUES
('MKT001', 'Marketing Manager', true),
('MKT002', 'Marketing Specialist', true),
('MKT003', 'Marketing Coordinator', true),
('DEV001', 'Software Developer', true),
('DEV002', 'Frontend Developer', true),
('SALES001', 'Sales Executive', true)
ON CONFLICT (position_code) DO NOTHING;