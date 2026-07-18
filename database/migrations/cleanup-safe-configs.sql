-- =====================================================
-- SCRIPT CLEANUP AN TOÀN - XÓA CONFIGS TRÙNG LẶP
-- =====================================================
-- Đã kiểm tra kỹ code, chỉ xóa configs KHÔNG AI DÙNG

BEGIN;

-- 1. BACKUP trước khi xóa (tạo bảng backup)
CREATE TABLE IF NOT EXISTS app_config_backup_20250916 AS
SELECT * FROM app_config WHERE key LIKE 'email.%' OR key LIKE 'ai.%';

-- Log backup
INSERT INTO app_config (key, value, description, category, data_type, is_public, is_active)
VALUES ('backup.cleanup_20250916', NOW()::text, 'Backup before cleanup configs', 'backup', 'string', false, true);

-- =====================================================
-- 2. XÓA CONFIGS AN TOÀN (Không ai sử dụng)
-- =====================================================

-- A. Email configs trùng lặp (KHÔNG AI DÙNG)
DELETE FROM app_config
WHERE key IN (
    'email.config.gmail_smtp',                    -- Trùng với email.smtp.gmail.*
    'email.config.n8n_webhook__default_'          -- Có thể dùng webhook.n8n_hr_automation.*
);

-- B. Gemini AI configs trùng lặp
DELETE FROM app_config
WHERE key IN (
    'ai.provider.gemini.model'                    -- Trùng với ai.gemini.model
);

-- =====================================================
-- 3. THỐNG NHẤT EMAIL CONFIGS
-- =====================================================

-- Đảm bảo có đủ SMTP configs từ gmail simple format
INSERT INTO app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES
-- Chỉ thêm nếu chưa có
('smtp_host', 'smtp.gmail.com', 'SMTP server host', 'email', 'string', false, false, true),
('smtp_port', '587', 'SMTP server port', 'email', 'string', false, false, true),
('smtp_secure', 'false', 'SMTP security (false=TLS, true=SSL)', 'email', 'string', false, false, true),
('smtp_username', 'nhansu@kienthanhtin.com', 'SMTP username', 'email', 'string', false, false, true),
('smtp_password', 'dywf pumi yofk tpbv', 'SMTP password', 'email', 'string', false, false, true),
('smtp_from_email', 'nhansu@kienthanhtin.com', 'From email address', 'email', 'string', false, false, true),
('smtp_from_name', 'Kiên Thành Tín Portal', 'From name', 'email', 'string', false, false, true)
ON CONFLICT (key) DO NOTHING;  -- Không ghi đè nếu đã có

-- =====================================================
-- 4. THỐNG NHẤT AI CONFIGS
-- =====================================================

-- Xóa configs AI thừa (giữ lại set chính)
DELETE FROM app_config
WHERE key IN (
    'ai.provider.gemini.enabled',                 -- Trùng với ai.gemini.enabled
    'ai.provider.openai.enabled'                  -- Không dùng
);

-- =====================================================
-- 5. XÓA CÁC CONFIGS DƯ THỪA KHÁC
-- =====================================================

-- Xóa các email configs Gmail phụ (từ pattern email.smtp.gmail.*)
DELETE FROM app_config
WHERE key LIKE 'email.smtp.gmail.%';             -- Thay bằng smtp_* chính

-- =====================================================
-- KIỂM TRA KẾT QUẢ
-- =====================================================

-- Hiển thị email configs còn lại
SELECT 'EMAIL CONFIGS AFTER CLEANUP:' as info;
SELECT key, value, category, is_active
FROM app_config
WHERE (key LIKE 'email.%' OR key LIKE 'smtp_%')
AND is_active = true
ORDER BY key;

-- Hiển thị AI configs còn lại
SELECT 'AI CONFIGS AFTER CLEANUP:' as info;
SELECT key, value, category, is_active
FROM app_config
WHERE key LIKE 'ai.%'
AND is_active = true
ORDER BY key;

-- Thống kê
SELECT 'CLEANUP SUMMARY:' as info;
SELECT
    COUNT(*) as total_configs,
    COUNT(CASE WHEN key LIKE 'email.%' OR key LIKE 'smtp_%' THEN 1 END) as email_configs,
    COUNT(CASE WHEN key LIKE 'ai.%' THEN 1 END) as ai_configs,
    COUNT(CASE WHEN key LIKE 'webhook.%' THEN 1 END) as webhook_configs
FROM app_config
WHERE is_active = true;

COMMIT;

-- =====================================================
-- ROLLBACK INSTRUCTIONS (NẾU CẦN KHÔI PHỤC)
-- =====================================================
/*
-- Khôi phục từ backup nếu có lỗi:
INSERT INTO app_config
SELECT * FROM app_config_backup_20250916
WHERE key NOT IN (SELECT key FROM app_config);

-- Hoặc khôi phục hoàn toàn:
DELETE FROM app_config WHERE key LIKE 'email.%' OR key LIKE 'ai.%';
INSERT INTO app_config SELECT * FROM app_config_backup_20250916;
*/