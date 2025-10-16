-- AI Prompts Configuration Table
-- Lưu các prompts cho AI extraction để user có thể customize

CREATE TABLE IF NOT EXISTS ai_extraction_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_name TEXT NOT NULL UNIQUE, -- 'full_name', 'email', 'phone', 'experience', etc.
  display_name TEXT NOT NULL, -- "Tên đầy đủ", "Email", "Số điện thoại"...
  prompt_template TEXT NOT NULL, -- Template prompt cho AI
  example_input TEXT, -- Ví dụ input
  example_output TEXT, -- Ví dụ output mong muốn
  field_type TEXT NOT NULL DEFAULT 'string', -- string, number, email, phone, date
  is_required BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0, -- Thứ tự ưu tiên khi extract
  validation_regex TEXT, -- Regex để validate kết quả
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- Index
CREATE INDEX idx_ai_prompts_field_name ON ai_extraction_prompts(field_name);
CREATE INDEX idx_ai_prompts_active ON ai_extraction_prompts(is_active);
CREATE INDEX idx_ai_prompts_priority ON ai_extraction_prompts(priority);

-- RLS Policies
ALTER TABLE ai_extraction_prompts ENABLE ROW LEVEL SECURITY;

-- Admin có thể làm tất cả
CREATE POLICY "Admin full access to ai_extraction_prompts"
  ON ai_extraction_prompts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role_name IN ('admin', 'senior_manager')
    )
  );

-- Tất cả user có thể đọc (để extract CV)
CREATE POLICY "All users can read ai_extraction_prompts"
  ON ai_extraction_prompts
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Insert default prompts
INSERT INTO ai_extraction_prompts (field_name, display_name, prompt_template, example_input, example_output, field_type, is_required, priority) VALUES
(
  'full_name',
  'Tên đầy đủ',
  'Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV. 
  Yêu cầu:
  - Phải là tên người thật (không phải tên công ty, chức danh)
  - Định dạng: Họ + Tên đệm + Tên
  - Viết hoa chữ cái đầu mỗi từ
  - Ví dụ: "Nguyễn Văn A", "Trần Thị B", "John Smith"
  
  Trả về CHÍNH XÁC tên trong CV, không được tự tạo hoặc đoán.',
  'CV có text: "Họ và tên: NGUYỄN VĂN A\nEmail: nguyen.a@example.com"',
  'Nguyễn Văn A',
  'string',
  true,
  1
),
(
  'email',
  'Email',
  'Trích xuất ĐỊA CHỈ EMAIL của ứng viên từ CV.
  Yêu cầu:
  - Phải có định dạng email hợp lệ (có @ và domain)
  - Ưu tiên email cá nhân, không phải email công ty cũ
  - Chỉ lấy 1 email chính
  - Ví dụ: "nguyen.a@gmail.com", "john.smith@example.com"
  
  Trả về CHÍNH XÁC email trong CV, không được tự tạo.',
  'CV có text: "Email: nguyen.vana@gmail.com\nPhone: 0901234567"',
  'nguyen.vana@gmail.com',
  'email',
  true,
  2
),
(
  'phone',
  'Số điện thoại',
  'Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV.
  Yêu cầu:
  - Định dạng Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx
  - Loại bỏ ký tự đặc biệt (dấu cách, dấu chấm, dấu gạch ngang)
  - Chỉ lấy 1 số điện thoại chính
  - Ví dụ: "0901234567", "+84901234567"
  
  Trả về CHÍNH XÁC số trong CV, không được tự tạo.',
  'CV có text: "Điện thoại: 090-123-4567\nEmail: test@example.com"',
  '0901234567',
  'phone',
  true,
  3
),
(
  'experience_years',
  'Số năm kinh nghiệm',
  'Trích xuất SỐ NĂM KINH NGHIỆM làm việc của ứng viên.
  Yêu cầu:
  - Tính tổng số năm làm việc từ tất cả công ty
  - Trả về số nguyên (ví dụ: 3, 5, 7)
  - Nếu CV có "2020-2023" + "2023-2025" = 5 năm
  - Nếu không rõ hoặc chưa có kinh nghiệm, trả về 0
  
  Chỉ trả về SỐ, không có text.',
  'CV có text: "Kinh nghiệm:\n- ABC Corp: 2020-2023 (3 năm)\n- XYZ Ltd: 2023-2025 (2 năm)"',
  '5',
  'number',
  false,
  4
),
(
  'education',
  'Học vấn',
  'Trích xuất TRÌNH ĐỘ HỌC VẤN cao nhất của ứng viên.
  Yêu cầu:
  - Chỉ lấy bằng cấp cao nhất (Đại học, Thạc sĩ, Tiến sĩ...)
  - Bao gồm tên trường nếu có
  - Ví dụ: "Đại học Bách Khoa TPHCM", "Thạc sĩ CNTT - ĐH Quốc Gia"
  
  Trả về CHÍNH XÁC thông tin trong CV.',
  'CV có text: "Học vấn:\n- 2015-2019: Đại học Bách Khoa TPHCM - Ngành CNTT"',
  'Đại học Bách Khoa TPHCM - Ngành CNTT',
  'string',
  false,
  5
),
(
  'salary_expectation',
  'Mức lương mong muốn',
  'Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên (VNĐ).
  Yêu cầu:
  - Trả về số tiền (ví dụ: 20000000 = 20 triệu)
  - Nếu có khoảng lương, lấy giá trị cao nhất
  - "15-20 triệu" → trả về 20000000
  - Nếu không có, trả về null
  
  Chỉ trả về SỐ (VNĐ), không có text.',
  'CV có text: "Mức lương mong muốn: 15-20 triệu VNĐ/tháng"',
  '20000000',
  'number',
  false,
  6
),
(
  'location',
  'Địa điểm làm việc',
  'Trích xuất ĐỊA ĐIỂM LÀM VIỆC mong muốn hoặc địa chỉ hiện tại.
  Yêu cầu:
  - Ưu tiên lấy thành phố/tỉnh (TP.HCM, Hà Nội, Đà Nẵng...)
  - Nếu có nhiều địa điểm, lấy địa điểm ưu tiên đầu tiên
  - Ví dụ: "TP. Hồ Chí Minh", "Hà Nội"
  
  Trả về tên thành phố/tỉnh.',
  'CV có text: "Địa chỉ: 123 Nguyễn Huệ, Quận 1, TP.HCM\nMong muốn: Làm việc tại TP.HCM hoặc Hà Nội"',
  'TP. Hồ Chí Minh',
  'string',
  false,
  7
),
(
  'career_objectives',
  'Mục tiêu nghề nghiệp',
  'Trích xuất MỤC TIÊU NGHỀ NGHIỆP hoặc tóm tắt về ứng viên.
  Yêu cầu:
  - Tóm tắt ngắn gọn mục tiêu, định hướng phát triển
  - Tối đa 200 từ
  - Bao gồm: vị trí mong muốn, kỹ năng chính, điểm mạnh
  
  Trả về đoạn text summary.',
  'CV có text: "Mục tiêu: Trở thành Senior Backend Developer, chuyên sâu về microservices và cloud architecture..."',
  'Trở thành Senior Backend Developer với 5 năm kinh nghiệm, chuyên sâu microservices, Node.js, AWS',
  'string',
  false,
  8
);

-- Function to update timestamp
CREATE OR REPLACE FUNCTION update_ai_prompts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ai_prompts_updated_at
  BEFORE UPDATE ON ai_extraction_prompts
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_prompts_updated_at();

-- Comments
COMMENT ON TABLE ai_extraction_prompts IS 'Lưu các prompts template cho AI extraction, user có thể customize qua UI';
COMMENT ON COLUMN ai_extraction_prompts.field_name IS 'Tên trường database (full_name, email, experience_years...)';
COMMENT ON COLUMN ai_extraction_prompts.prompt_template IS 'Template prompt gửi cho AI, có thể chứa placeholders';
COMMENT ON COLUMN ai_extraction_prompts.priority IS 'Thứ tự ưu tiên khi extract, số nhỏ = ưu tiên cao';
