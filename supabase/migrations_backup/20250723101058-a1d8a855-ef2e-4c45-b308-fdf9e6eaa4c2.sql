-- Create sequence for hr_action_types
CREATE SEQUENCE IF NOT EXISTS hr_action_types_id_seq;

-- Create hr_action_types table
CREATE TABLE public.hr_action_types (
  id INTEGER NOT NULL DEFAULT nextval('hr_action_types_id_seq'::regclass) PRIMARY KEY,
  code VARCHAR NOT NULL UNIQUE,
  label VARCHAR NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.hr_action_types ENABLE ROW LEVEL SECURITY;

-- Create policies for hr_action_types
CREATE POLICY "hr_action_types_select_consolidated" 
ON public.hr_action_types 
FOR SELECT 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  (auth.role() = 'authenticated' AND is_active = true)
);

CREATE POLICY "hr_action_types_modify_consolidated" 
ON public.hr_action_types 
FOR ALL 
USING (
  (auth.jwt() ->> 'role')::text = 'service_role'::text OR
  (auth.jwt() ->> 'role')::text = 'hr_admin'::text OR 
  (auth.jwt() ->> 'email')::text = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Create frontend read policy
CREATE POLICY "frontend_hr_action_types_read" 
ON public.hr_action_types 
FOR SELECT 
USING (is_active = true);

-- Insert default hr_action_types
INSERT INTO public.hr_action_types (code, label, description, sort_order) VALUES
('STATUS_CHANGE', 'Thay đổi trạng thái', 'Thay đổi trạng thái ứng viên', 1),
('EMAIL_SENT', 'Gửi email', 'Gửi email cho ứng viên', 2),
('INTERVIEW_SCHEDULED', 'Lên lịch phỏng vấn', 'Lên lịch phỏng vấn cho ứng viên', 3),
('INTERVIEW_COMPLETED', 'Hoàn thành phỏng vấn', 'Hoàn thành phỏng vấn ứng viên', 4),
('OFFER_SENT', 'Gửi offer', 'Gửi thư mời làm việc', 5),
('OFFER_ACCEPTED', 'Chấp nhận offer', 'Ứng viên chấp nhận offer', 6),
('OFFER_DECLINED', 'Từ chối offer', 'Ứng viên từ chối offer', 7),
('NOTES_ADDED', 'Thêm ghi chú', 'Thêm ghi chú cho ứng viên', 8),
('DOCUMENT_UPLOADED', 'Tải tài liệu', 'Tải lên tài liệu của ứng viên', 9),
('EMAIL_LOGS_CLEANUP', 'Dọn dẹp email logs', 'Tự động dọn dẹp email logs cũ', 10),
('OTHER', 'Khác', 'Hành động khác', 99);

-- Add foreign key constraint to hr_actions table
ALTER TABLE public.hr_actions 
ADD CONSTRAINT fk_hr_actions_action_type 
FOREIGN KEY (action_type) 
REFERENCES public.hr_action_types(code);