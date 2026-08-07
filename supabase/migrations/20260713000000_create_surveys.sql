-- Migration: Create Surveys, Questions, Responses tables for General Survey System
-- Date: 2026-07-13

-- 1. Create surveys table
CREATE TABLE IF NOT EXISTS public.surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    settings JSONB NOT NULL DEFAULT '{"duplicate_check": "none", "paging": "pagination", "questions_per_page": 2}'::jsonb,
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- 2. Create survey_questions table
CREATE TABLE IF NOT EXISTS public.survey_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    hint TEXT,
    type TEXT NOT NULL, -- 'text', 'paragraph', 'radio', 'checkbox', 'likert', 'nps'
    options JSONB, -- Array of strings for choices, or scale bounds JSON
    required BOOLEAN NOT NULL DEFAULT false,
    sort_order INTEGER NOT NULL,
    section_title TEXT, -- Heading / Group name (e.g. 'Phần A', 'Phần B')
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create survey_responses table
CREATE TABLE IF NOT EXISTS public.survey_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
    email TEXT,
    phone TEXT,
    respondent_info JSONB NOT NULL DEFAULT '{}'::jsonb, -- e.g. name, department
    answers JSONB NOT NULL DEFAULT '{}'::jsonb, -- { question_id: value }
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_survey_questions_survey_id ON public.survey_questions(survey_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_id ON public.survey_responses(survey_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_email ON public.survey_responses(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_survey_responses_phone ON public.survey_responses(phone) WHERE phone IS NOT NULL;

-- Enable Row Level Security
ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- surveys:
-- Public can view published surveys
DROP POLICY IF EXISTS "Allow public select of published surveys" ON public.surveys;
CREATE POLICY "Allow public select of published surveys" 
ON public.surveys FOR SELECT 
USING (is_published = true);

-- Authenticated users (admin/creators) can do anything
DROP POLICY IF EXISTS "Allow authenticated users full access to surveys" ON public.surveys;
CREATE POLICY "Allow authenticated users full access to surveys" 
ON public.surveys FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- survey_questions:
-- Public can view questions of published surveys
DROP POLICY IF EXISTS "Allow public select of survey questions" ON public.survey_questions;
CREATE POLICY "Allow public select of survey questions" 
ON public.survey_questions FOR SELECT 
USING (
    EXISTS (
        SELECT 1 FROM public.surveys 
        WHERE surveys.id = survey_questions.survey_id AND surveys.is_published = true
    )
);

-- Authenticated users can do anything
DROP POLICY IF EXISTS "Allow authenticated users full access to survey_questions" ON public.survey_questions;
CREATE POLICY "Allow authenticated users full access to survey_questions" 
ON public.survey_questions FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- survey_responses:
-- Public can insert responses
DROP POLICY IF EXISTS "Allow public insert of survey responses" ON public.survey_responses;
CREATE POLICY "Allow public insert of survey responses" 
ON public.survey_responses FOR INSERT 
WITH CHECK (true);

-- Authenticated users can select and delete responses (to view results)
DROP POLICY IF EXISTS "Allow authenticated users select and delete survey responses" ON public.survey_responses;
CREATE POLICY "Allow authenticated users select and delete survey responses" 
ON public.survey_responses FOR SELECT 
TO authenticated 
USING (true);

DROP POLICY IF EXISTS "Allow authenticated users delete survey responses" ON public.survey_responses;
CREATE POLICY "Allow authenticated users delete survey responses" 
ON public.survey_responses FOR DELETE 
TO authenticated 
USING (true);

-- 4. RPC for anonymous duplicate checking (SECURITY DEFINER bypasses RLS safely)
CREATE OR REPLACE FUNCTION public.check_survey_duplicate(
    p_survey_id UUID,
    p_email TEXT,
    p_phone TEXT,
    p_name TEXT DEFAULT NULL,
    p_rule TEXT DEFAULT 'both'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    IF p_rule = 'email' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND p_email IS NOT NULL AND p_email <> '' AND LOWER(email) = LOWER(p_email)
        ) INTO v_exists;
    ELSIF p_rule = 'phone' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND p_phone IS NOT NULL AND p_phone <> '' AND phone = p_phone
        ) INTO v_exists;
    ELSIF p_rule = 'all' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND p_email IS NOT NULL AND p_email <> '' AND LOWER(email) = LOWER(p_email)
              AND p_phone IS NOT NULL AND p_phone <> '' AND phone = p_phone
              AND p_name IS NOT NULL AND p_name <> '' AND LOWER(respondent_info->>'name') = LOWER(p_name)
        ) INTO v_exists;
    ELSE -- 'both' (default)
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND (
                  (p_email IS NOT NULL AND p_email <> '' AND LOWER(email) = LOWER(p_email))
                  OR 
                  (p_phone IS NOT NULL AND p_phone <> '' AND phone = p_phone)
              )
        ) INTO v_exists;
    END IF;
    
    RETURN v_exists;
END;
$$;

-- 5. Seed default survey data: "Đánh giá AI Agent tạo đơn hàng"
-- Fixed UUID for this survey: a1ba2fa5-87bd-460d-8523-28956557cb2b
INSERT INTO public.surveys (id, title, description, settings, is_published)
VALUES (
    'a1ba2fa5-87bd-460d-8523-28956557cb2b',
    'Phiếu đánh giá AI Agent tạo đơn hàng',
    'Dành cho nhân viên kinh doanh trực tiếp sử dụng AI Agent để tạo đơn hàng từ hình ảnh/file khách gửi, đồng bộ vào MISA CRM. Trả lời trung thực theo trải nghiệm thực tế của anh/chị — không có câu trả lời đúng/sai.',
    '{"duplicate_check": "email", "paging": "pagination", "questions_per_page": 2}'::jsonb,
    true
)
ON CONFLICT (id) DO UPDATE 
SET title = EXCL-- Seed survey questions
DELETE FROM public.survey_questions 
WHERE survey_id = 'a1ba2fa5-87bd-460d-8523-28956557cb2b'
  AND id NOT IN (
    '4a9addb6-aa4a-4f8a-9865-3976f4d6e32f',
    '25d3ab83-f25d-47f5-a430-03d1be012fff',
    'fd2ddbfe-7fbc-4567-9c4e-5ee086da6ff6',
    '8701dfe3-7630-4ae3-baa6-0295f6ef29b5',
    '28af64d3-eabe-4feb-90dd-adfd290f93d8',
    'e6972d39-6403-4cd9-a4ae-beea6b4262ca',
    '68b898b5-e3bd-48b7-97f7-e6ea510f5ad1',
    'bf18c8cb-c094-45fc-a044-6e973145e6c8',
    '42d4e307-6146-410c-9797-1e9e97d830a7',
    '4fc4a756-860d-4eae-81b5-17710b2d0fea',
    '1854c8d6-8ff0-4429-a78e-e5cbd91733f6',
    '1d41591b-7f81-435a-8a66-7286bfd921bf',
    '6737a714-91b7-4b99-b824-00c16aa821c4',
    '750d3e8e-67b1-4064-8e44-4b15d4453b53',
    'f9009d60-72fc-4646-99c7-a45c3e575649',
    'b55f8fa8-a373-4014-92d7-07a1d4e0265e',
    '6efbb26d-17ee-44e9-8019-b9b5edd9852c',
    'bf6c85f2-cea4-4b76-9ad2-f8bf40d50c29',
    '9d6e8bf9-1dbc-45b0-93f9-28bbdbf188e6',
    '60accc11-1dd7-45f5-a5c7-f730e6df0ca8',
    '9fe987bc-bf2f-44f9-9cf2-f7032995cea2',
    'dd9f0815-d53c-4457-b3c1-394338348e1c',
    'fb9649a4-feba-4271-911a-b28e2b04bff5'
  );

-- Phần A: Thông tin chung
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('4a9addb6-aa4a-4f8a-9865-3976f4d6e32f', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Họ và tên nhân viên đánh giá', 'VD: Nguyễn Văn A', 'text', NULL, true, 1, 'Phần A: Thông tin chung'),
('25d3ab83-f25d-47f5-a430-03d1be012fff', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Bộ phận / nhóm kinh doanh', 'VD: Kinh doanh miền Nam', 'text', NULL, true, 2, 'Phần A: Thông tin chung'),
('fd2ddbfe-7fbc-4567-9c4e-5ee086da6ff6', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Anh/chị đã sử dụng AI Agent này bao lâu?', NULL, 'radio', '["Dưới 1 tháng", "1–3 tháng", "3–6 tháng", "Trên 6 tháng"]'::jsonb, true, 3, 'Phần A: Thông tin chung'),
('8701dfe3-7630-4ae3-baa6-0295f6ef29b5', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Tần suất sử dụng để tạo đơn hàng', NULL, 'radio', '["Hằng ngày", "Vài lần / tuần", "Vài lần / tháng", "Hiếm khi"]'::jsonb, true, 4, 'Phần A: Thông tin chung')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Phần B: AI Agent hỗ trợ công việc thế nào
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('28af64d3-eabe-4feb-90dd-adfd290f93d8', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'AI Agent giúp ích cụ thể ở điểm nào? (chọn tất cả đáp ứng đúng)', NULL, 'checkbox', '["Tạo đơn hàng nhanh hơn so với nhập tay", "Giảm sai sót khi nhập liệu (số lượng, mã hàng, khách hàng...)", "Xử lý được đơn hàng ngoài giờ / khi đang bận tiếp khách khác", "Giảm phụ thuộc vào việc phải tự gõ tay từng đơn", "Không giúp ích đáng kể so với cách làm cũ"]'::jsonb, true, 5, 'Phần B: AI Agent hỗ trợ công việc thế nào'),
('e6972d39-6403-4cd9-a4ae-beea6b4262ca', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Ước tính bao nhiêu % khối lượng công việc tạo đơn hàng hiện nay do AI Agent đảm nhiệm', NULL, 'radio', '["Dưới 20%", "20–50%", "50–80%", "Trên 80%"]'::jsonb, true, 6, 'Phần B: AI Agent hỗ trợ công việc thế nào'),
('68b898b5-e3bd-48b7-97f7-e6ea510f5ad1', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Nếu ngày mai AI Agent này bị gỡ bỏ hoàn toàn, anh/chị sẽ...', 'Đây là câu hỏi quan trọng nhất để đánh giá mức độ "cần thiết thật sự" của công cụ.', 'radio', '["Rất khó khăn — ảnh hưởng lớn đến công việc hằng ngày", "Hơi bất tiện, nhưng vẫn xoay sở được", "Không ảnh hưởng gì nhiều, quay lại làm thủ công cũng ổn"]'::jsonb, true, 7, 'Phần B: AI Agent hỗ trợ công việc thế nào'),
('bf18c8cb-c094-45fc-a044-6e973145e6c8', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Lý do cho lựa chọn trên', 'VD: vì khối lượng đơn hàng của tôi hằng ngày rất lớn, không thể nhập tay kịp...', 'paragraph', NULL, true, 8, 'Phần B: AI Agent hỗ trợ công việc thế nào'),
('42d4e307-6146-410c-9797-1e9e97d830a7', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Nếu phải quay lại làm thủ công 100%, thời gian xử lý đơn hàng của anh/chị sẽ', NULL, 'radio', '["Không đổi đáng kể", "Tăng nhẹ", "Tăng đáng kể", "Tăng rất nhiều (gấp đôi trở lên)"]'::jsonb, false, 9, 'Phần B: AI Agent hỗ trợ công việc thế nào')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Phần C: Lỗi & sự cố gặp phải
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('4fc4a756-860d-4eae-81b5-17710b2d0fea', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Loại lỗi anh/chị từng gặp (chọn tất cả đáp ứng đúng)', NULL, 'checkbox', '["AI đọc sai thông tin từ ảnh/file (khách hàng, số lượng, mã hàng...)", "Tạo trùng đơn hàng", "Không đồng bộ được sang MISA CRM", "Phản hồi chậm / bị treo", "Thiếu trường dữ liệu / sai định dạng đơn hàng", "Chưa gặp lỗi nào"]'::jsonb, false, 10, 'Phần C: Lỗi & sự cố gặp phải'),
('1854c8d6-8ff0-4429-a78e-e5cbd91733f6', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Tần suất gặp lỗi (bất kỳ loại nào ở trên)', NULL, 'radio', '["Hầu như không", "Thỉnh thoảng", "Thường xuyên", "Rất thường xuyên"]'::jsonb, true, 11, 'Phần C: Lỗi & sự cố gặp phải'),
('1d41591b-7f81-435a-8a66-7286bfd921bf', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Khi lỗi xảy ra, mức độ ảnh hưởng đến đơn hàng / khách hàng thực tế', 'Thang điểm 1 (Không ảnh hưởng gì) đến 5 (Ảnh hưởng nghiêm trọng)', 'likert', '{"min_label": "Không ảnh hưởng gì", "max_label": "Ảnh hưởng nghiêm trọng", "min_value": 1, "max_value": 5}'::jsonb, false, 12, 'Phần C: Lỗi & sự cố gặp phải')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Phần D: Ý định sử dụng tiếp
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('6737a714-91b7-4b99-b824-00c16aa821c4', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Anh/chị có muốn tiếp tục sử dụng AI Agent này không?', NULL, 'radio', '["Chắc chắn muốn tiếp tục", "Muốn tiếp tục, nhưng cần cải thiện", "Còn phân vân", "Muốn ngừng sử dụng"]'::jsonb, true, 13, 'Phần D: Ý định sử dụng tiếp'),
('750d3e8e-67b1-4064-8e44-4b15d4453b53', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Lý do cho lựa chọn trên', 'VD: cần cải thiện độ chính xác trước khi dùng lâu dài...', 'paragraph', NULL, true, 14, 'Phần D: Ý định sử dụng tiếp'),
('f9009d60-72fc-4646-99c7-a45c3e575649', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Khả năng anh/chị giới thiệu / đề xuất dùng AI Agent này cho đồng nghiệp khác (0 = chắc chắn không, 10 = chắc chắn có)', 'Thang điểm từ 0 (Chắc chắn không) đến 10 (Chắc chắn có)', 'nps', '{"min_label": "Chắc chắn không", "max_label": "Chắc chắn có", "min_value": 0, "max_value": 10}'::jsonb, false, 15, 'Phần D: Ý định sử dụng tiếp')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Phần E: Thang điểm đánh giá
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('b55f8fa8-a373-4014-92d7-07a1d4e0265e', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Độ chính xác khi AI xử lý đơn hàng từ ảnh/file', NULL, 'likert', '{"min_label": "Rất kém", "max_label": "Rất tốt", "min_value": 1, "max_value": 5}'::jsonb, true, 16, 'Phần E: Thang điểm đánh giá'),
('6efbb26d-17ee-44e9-8019-b9b5edd9852c', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Tốc độ xử lý đơn hàng', NULL, 'likert', '{"min_label": "Rất chậm", "max_label": "Rất nhanh", "min_value": 1, "max_value": 5}'::jsonb, true, 17, 'Phần E: Thang điểm đánh giá'),
('bf6c85f2-cea4-4b76-9ad2-f8bf40d50c29', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Độ ổn định / ít lỗi khi sử dụng', NULL, 'likert', '{"min_label": "Hay lỗi / gián đoạn", "max_label": "Rất ổn định", "min_value": 1, "max_value": 5}'::jsonb, true, 18, 'Phần E: Thang điểm đánh giá'),
('9d6e8bf9-1dbc-45b0-93f9-28bbdbf188e6', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Mức độ dễ sử dụng', NULL, 'likert', '{"min_label": "Khó dùng", "max_label": "Rất dễ dùng", "min_value": 1, "max_value": 5}'::jsonb, true, 19, 'Phần E: Thang điểm đánh giá'),
('60accc11-1dd7-45f5-a5c7-f730e6df0ca8', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Mức độ hữu ích tổng thể trong công việc hằng ngày', NULL, 'likert', '{"min_label": "Không hữu ích", "max_label": "Rất hữu ích", "min_value": 1, "max_value": 5}'::jsonb, true, 20, 'Phần E: Thang điểm đánh giá'),
('9fe987bc-bf2f-44f9-9cf2-f7032995cea2', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Hài lòng tổng thể', NULL, 'likert', '{"min_label": "Rất không hài lòng", "max_label": "Rất hài lòng", "min_value": 1, "max_value": 5}'::jsonb, true, 21, 'Phần E: Thang điểm đánh giá')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Phần F: Góp ý mở
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('ce327934-b83a-4e0c-98e1-a194c5df3060', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Vấn đề anh/chị gặp phải thường xuyên nhất', 'VD: AI đọc sai số lượng khi ảnh chụp mờ, thường phải chụp lại...', 'paragraph', NULL, false, 22, 'Phần F: Góp ý mở'),
('d9513639-a5ed-4fb0-81f0-dcb7e64e8aa3', 'a1ba2fa5-87bd-460d-8523-28956557cb2b', 'Đề xuất cải tiến', 'VD: Thêm cảnh báo khi AI không chắc chắn về thông tin đọc được...', 'paragraph', NULL, false, 23, 'Phần F: Góp ý mở')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- 6. Seed default survey data: "Khảo sát nhu cầu đào tạo Tư duy & Ứng dụng AI trong công việc"
-- Fixed UUID for this survey: e2ba2fa5-87bd-460d-8523-28956557cb2b
INSERT INTO public.surveys (id, title, description, settings, is_published)
VALUES (
    'e2ba2fa5-87bd-460d-8523-28956557cb2b',
    'Khảo sát nhu cầu đào tạo "Tư duy & Ứng dụng AI trong công việc"',
    'IT đề xuất điều chỉnh chương trình đào tạo automation (N8N → AI) để sát nhu cầu thực tế phòng ban, gồm 3 buổi. Kết quả khảo sát là căn cứ để IT lên nội dung chi tiết. \nThời gian hoàn thành khảo sát: ~3 phút.\n\nLưu ý: 3 buổi đào tạo này tập trung vào các kỹ năng AI ứng dụng chung cho nhiều phòng ban. Với các nhu cầu đặc thù riêng của từng phòng (ví dụ: Marketing, Sales...), IT sẽ ghi nhận và trao đổi thêm để sắp xếp phù hợp ở phạm vi riêng.',
    '{"duplicate_check": "email", "paging": "section", "questions_per_page": 2, "font_family": "Montserrat", "theme_color": "#0f1b3d", "border_radius": "Mặc định", "base_font_size": "14px", "survey_type": "employee_opinion"}'::jsonb,
    true
)
ON CONFLICT (id) DO UPDATE 
SET title = EXCLUDED.title, description = EXCLUDED.description, settings = EXCLUDED.settings;

-- Seed survey questions for "Khảo sát nhu cầu đào tạo Tư duy & Ứng dụng AI trong công việc"
DELETE FROM public.survey_questions 
WHERE survey_id = 'e2ba2fa5-87bd-460d-8523-28956557cb2b'
  AND id NOT IN (
    '1ecdf243-1c33-4b43-b151-a47f37c0abff',
    '457fb066-66f6-4979-9473-da54ce131602',
    '4cbe3ab4-6a8f-48fc-8981-bf3c6ec17b85',
    '8f469053-ac66-4fbc-b4fd-ea98daf2943c',
    '0295355c-7564-451d-988a-cf91916016f4',
    'fe777053-7cd9-497b-a6f9-51c3da7acb67',
    '9c20a76e-bc7e-4c4f-89da-bdb214a7ef04',
    'ca9ad034-204a-495c-a807-440896e6ca82'
  );

-- Slide 2: Thông tin người trả lời
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('1ecdf243-1c33-4b43-b151-a47f37c0abff', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Họ và tên', 'VD: Nguyễn Văn A', 'text', NULL, true, 1, 'Slide 2 — Thông tin người trả lời'),
('457fb066-66f6-4979-9473-da54ce131602', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Phòng ban', 'VD: Phòng Kế toán, Phòng HR, ...', 'text', NULL, true, 2, 'Slide 2 — Thông tin người trả lời'),
('4cbe3ab4-6a8f-48fc-8981-bf3c6ec17b85', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Mức độ đã dùng AI', NULL, 'radio', '["Chưa từng", "Thỉnh thoảng", "Thường xuyên"]'::jsonb, true, 3, 'Slide 2 — Thông tin người trả lời')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Slide 3: Công việc muốn ứng dụng AI
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('8f469053-ac66-4fbc-b4fd-ea98daf2943c', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Nhóm công việc chính Anh/Chị nghĩ có thể dùng AI để làm nhanh/hiệu quả hơn?', 'Chọn một nhóm công việc từ danh sách', 'select', '["Soạn thảo văn bản / viết email", "Tóm tắt & tổng hợp tài liệu", "Xử lý dữ liệu Excel & báo cáo", "Lên ý tưởng / Content Marketing", "Khác"]'::jsonb, true, 4, 'Slide 3 — Công việc muốn ứng dụng AI'),
('0295355c-7564-451d-988a-cf91916016f4', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Chi tiết công việc cụ thể Anh/Chị muốn ứng dụng AI', 'Gợi ý: soạn email mẫu cho khách hàng, tóm tắt báo cáo dự án, lập công thức Excel tính toán doanh thu, lên ý tưởng content quảng cáo...', 'paragraph', NULL, true, 5, 'Slide 3 — Công việc muốn ứng dụng AI')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Slide 4: Chọn chủ đề ưu tiên (multi-select, chọn tối đa 3)
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('fe777053-7cd9-497b-a6f9-51c3da7acb67', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Chọn các chủ đề anh/chị muốn ưu tiên đào tạo (chọn tối đa 3)', 'Chọn các chủ đề anh/chị cần nhất', 'checkbox', '["Viết prompt hiệu quả (prompt engineering cơ bản)", "Dùng AI soạn thảo & tổng hợp văn bản (email, báo cáo, tóm tắt tài liệu)", "Dùng AI xử lý dữ liệu Excel (công thức, tổng hợp, tóm tắt)", "Khác (ghi rõ)"]'::jsonb, true, 6, 'Slide 4 — Chọn chủ đề ưu tiên (chọn tối đa 3)')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title;

-- Slide 5: Góp ý thêm
INSERT INTO public.survey_questions (id, survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('9c20a76e-bc7e-4c4f-89da-bdb214a7ef04', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Anh/Chị đề xuất ngày/khung giờ nào thuận tiện để tham dự?', 'Lưu ý: Các buổi đào tạo sẽ theo hình thức hướng dẫn cách làm (lý thuyết + demo minh họa).\nVí dụ: Chiều thứ 3 và thứ 5 (14h-16h), hoặc Sáng thứ 7...', 'paragraph', NULL, true, 7, 'Slide 5 — Góp ý thêm'),
('ca9ad034-204a-495c-a807-440896e6ca82', 'e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Ý kiến/đề xuất khác', 'Ý kiến/đề xuất khác của anh/chị về chương trình đào tạo (không bắt buộc)', 'paragraph', NULL, false, 8, 'Slide 5 — Góp ý thêm')
ON CONFLICT (id) DO UPDATE SET 
  survey_id = EXCLUDED.survey_id, title = EXCLUDED.title, hint = EXCLUDED.hint, type = EXCLUDED.type, 
  options = EXCLUDED.options, required = EXCLUDED.required, sort_order = EXCLUDED.sort_order, section_title = EXCLUDED.section_title; dụng AI'),
('e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Chi tiết công việc cụ thể Anh/Chị muốn ứng dụng AI', 'Gợi ý: soạn email mẫu cho khách hàng, tóm tắt báo cáo dự án, lập công thức Excel tính toán doanh thu, lên ý tưởng content quảng cáo...', 'paragraph', NULL, true, 5, 'Slide 3 — Công việc muốn ứng dụng AI');

-- Slide 4: Chọn chủ đề ưu tiên (multi-select, chọn tối đa 3)
INSERT INTO public.survey_questions (survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Chọn các chủ đề anh/chị muốn ưu tiên đào tạo (chọn tối đa 3)', 'Chọn các chủ đề anh/chị cần nhất', 'checkbox', '["Viết prompt hiệu quả (prompt engineering cơ bản)", "Dùng AI soạn thảo & tổng hợp văn bản (email, báo cáo, tóm tắt tài liệu)", "Dùng AI xử lý dữ liệu Excel (công thức, tổng hợp, tóm tắt)", "Khác (ghi rõ)"]'::jsonb, true, 6, 'Slide 4 — Chọn chủ đề ưu tiên (chọn tối đa 3)');

-- Slide 5: Góp ý thêm
INSERT INTO public.survey_questions (survey_id, title, hint, type, options, required, sort_order, section_title) VALUES
('e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Anh/Chị đề xuất ngày/khung giờ nào thuận tiện để tham dự?', 'Lưu ý: Các buổi đào tạo sẽ theo hình thức hướng dẫn cách làm (lý thuyết + demo minh họa).\nVí dụ: Chiều thứ 3 và thứ 5 (14h-16h), hoặc Sáng thứ 7...', 'paragraph', NULL, true, 7, 'Slide 5 — Góp ý thêm'),
('e2ba2fa5-87bd-460d-8523-28956557cb2b', 'Ý kiến/đề xuất khác', 'Ý kiến/đề xuất khác của anh/chị về chương trình đào tạo (không bắt buộc)', 'paragraph', NULL, false, 8, 'Slide 5 — Góp ý thêm');
