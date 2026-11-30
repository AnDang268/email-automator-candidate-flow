-- =====================================================
-- BẢNG CẤU HÌNH NHÀ CUNG CẤP AI ĐỘNG (HOT-RELOADABLE AI CONFIG)
-- =====================================================

-- 1. Bảng lưu trữ cấu hình chung (Key-Value)
CREATE TABLE IF NOT EXISTS public.app_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT UNIQUE NOT NULL,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Kích hoạt RLS bảo vệ cấu hình
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Cho phép người dùng đọc cấu hình công khai
CREATE POLICY "Allow public read app_config" ON public.app_config
    FOR SELECT USING (true);

-- Chỉ admin mới có quyền sửa đổi cấu hình AI
CREATE POLICY "Allow admin full access app_config" ON public.app_config
    FOR ALL TO authenticated
    USING (auth.jwt() ->> 'role' = 'admin' OR auth.jwt() ->> 'email' LIKE '%@admin.com');

-- 3. Cấu hình mẫu danh sách các nhà cung cấp AI dạng JSON
INSERT INTO public.app_config (key, value, description)
VALUES (
    'ai_providers_list',
    '[
        {
            "id": "gemini",
            "name": "Google Gemini",
            "provider": "gemini",
            "model": "gemini-1.5-flash",
            "enabled": true,
            "temperature": 0.3,
            "maxTokens": 4000,
            "description": "Mô hình xử lý siêu nhanh, chi phí tối ưu"
        },
        {
            "id": "openai",
            "name": "OpenAI GPT-4o Mini",
            "provider": "openai",
            "model": "gpt-4o-mini",
            "enabled": false,
            "temperature": 0.2,
            "maxTokens": 4000,
            "description": "Mô hình lập luận logic mạnh"
        },
        {
            "id": "deepseek",
            "name": "DeepSeek V3",
            "provider": "deepseek",
            "model": "deepseek-chat",
            "enabled": false,
            "temperature": 0.2,
            "maxTokens": 4000,
            "description": "Chi phí cực rẻ, chất lượng cao"
        }
    ]',
    'Danh sách cấu hình các AI Providers phục vụ Universal AI Gateway'
)
ON CONFLICT (key) DO NOTHING;
