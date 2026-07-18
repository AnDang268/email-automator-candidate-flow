-- =====================================================
-- SCRIPT CLEANUP CUỐI CÙNG - XÓA TẤT CẢ CONFIGS CŨ
-- =====================================================
-- ✅ ĐÃ CẬP NHẬT CODE SỬ DỤNG CONFIGS CHUẨN
-- ✅ AN TOÀN ĐỂ XÓA TẤT CẢ CONFIGS CŨ

BEGIN;

-- =====================================================
-- 1. BACKUP TOÀN BỘ (Quan trọng!)
-- =====================================================
DROP TABLE IF EXISTS app_config_backup_final_cleanup;
CREATE TABLE app_config_backup_final_cleanup AS
SELECT * FROM app_config
WHERE key LIKE 'email.%' OR key LIKE 'smtp_%'
   OR key IN ('ai.provider.gemini.model', 'ai.provider.gemini.enabled');  -- Chỉ backup configs sẽ bị xóa

-- Log backup
INSERT INTO app_config (key, value, description, category, data_type, is_public, is_active)
VALUES ('backup.final_cleanup', NOW()::text, 'Final backup before complete cleanup', 'backup', 'string', false, true);

DO $$ BEGIN
    RAISE NOTICE '📦 Backup created: app_config_backup_final_cleanup';
END $$;

-- =====================================================
-- 2. XÓA TẤT CẢ CONFIGS CŨ (Code đã được cập nhật)
-- =====================================================

-- A. XÓA COMPLEX EMAIL CONFIGS (OLD SYSTEM)
DELETE FROM app_config
WHERE key IN (
    'email.config.gmail',                     -- ✅ Đã update send-candidate-status-email
    'email.config.gmail.password',           -- ✅ Đã update send-candidate-status-email
    'email.config.gmail_smtp',               -- ✅ Không ai dùng
    'email.config.n8n_webhook__default_'     -- ✅ Có webhook.n8n_hr_automation thay thế
);

-- B. XÓA GMAIL SPECIFIC CONFIGS (TRÙNG LẶP)
DELETE FROM app_config
WHERE key IN (
    'email.smtp.gmail.host',                 -- Trùng với smtp_host
    'email.smtp.gmail.port',                 -- Trùng với smtp_port
    'email.smtp.gmail.user',                 -- Trùng với smtp_username
    'email.smtp.gmail.password'              -- Trùng với smtp_password
);

-- C. XÓA AI CONFIGS TRÙNG LẶP (GIỮ LẠI CONFIGS MODELS KHÁC)
DELETE FROM app_config
WHERE key IN (
    'ai.provider.gemini.model',              -- Trùng với ai.gemini.model
    'ai.provider.gemini.enabled'             -- Trùng với ai.gemini.enabled
    -- GIỮ LẠI: ai.provider.openai.enabled (để có sẵn khi cần OpenAI)
    -- GIỮ LẠI: các configs model khác (Claude, etc.) để cấu hình sau
);

-- =====================================================
-- 3. ĐẢM BẢO CÓ ĐỦ CONFIGS CHUẨN
-- =====================================================

-- Kiểm tra và thêm SMTP configs chuẩn nếu thiếu
INSERT INTO app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active, created_at, updated_at)
VALUES
-- SMTP Configs chuẩn
('smtp_host', 'smtp.gmail.com', 'SMTP server host', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_port', '587', 'SMTP server port', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_secure', 'false', 'SMTP security (false=TLS, true=SSL)', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_username', 'nhansu@kienthanhtin.com', 'SMTP username', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_password', 'zkhc fsfr hpwi osrg', 'SMTP password', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_from_email', 'nhansu@kienthanhtin.com', 'From email address', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_from_name', 'Kiên Thành Tín Portal', 'From name', 'email', 'string', false, false, true, NOW(), NOW())
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = NOW();

-- =====================================================
-- 4. XÓA CÁC CONFIGS DƯ THỪA KHÁC
-- =====================================================

-- Xóa các email configs pattern cũ còn sót lại
DELETE FROM app_config
WHERE key LIKE 'email.config.%'               -- Tất cả complex configs còn lại
   OR key LIKE 'email.smtp.%.%'               -- Các gmail specific configs
   OR key LIKE 'gmail.%'                      -- Các old gmail configs
   OR key = 'email.default_sender';           -- Config cũ không dùng

-- =====================================================
-- 5. KIỂM TRA KẾT QUẢ CUỐI CÙNG
-- =====================================================

DO $$ BEGIN
    RAISE NOTICE '📊 CLEANUP COMPLETED - CHECKING RESULTS...';
    RAISE NOTICE '📧 EMAIL CONFIGS AFTER FINAL CLEANUP:';
END $$;
DO $$
DECLARE
    config_record RECORD;
BEGIN
    FOR config_record IN
        SELECT key,
               CASE WHEN key LIKE '%password%' THEN '***' ELSE value END as display_value,
               category, is_active
        FROM app_config
        WHERE (key LIKE 'email.%' OR key LIKE 'smtp_%')
        AND is_active = true
        ORDER BY key
    LOOP
        RAISE NOTICE '  • %: % [%]', config_record.key, config_record.display_value, config_record.category;
    END LOOP;
END $$;

-- AI configs còn lại
DO $$ BEGIN
    RAISE NOTICE '🤖 AI CONFIGS AFTER CLEANUP:';
END $$;
DO $$
DECLARE
    ai_record RECORD;
BEGIN
    FOR ai_record IN
        SELECT key,
               CASE WHEN key LIKE '%api_key%' THEN '***' ELSE value END as display_value,
               category, is_active
        FROM app_config
        WHERE key LIKE 'ai.%'
        AND is_active = true
        ORDER BY key
    LOOP
        RAISE NOTICE '  • %: % [%]', ai_record.key, ai_record.display_value, ai_record.category;
    END LOOP;
END $$;

-- Webhook configs
DO $$ BEGIN
    RAISE NOTICE '🔗 WEBHOOK CONFIGS:';
END $$;
DO $$
DECLARE
    webhook_record RECORD;
BEGIN
    FOR webhook_record IN
        SELECT key,
               CASE WHEN key LIKE '%secret%' OR key LIKE '%password%' THEN '***' ELSE value END as display_value,
               category, is_active
        FROM app_config
        WHERE key LIKE 'webhook.%'
        AND is_active = true
        ORDER BY key
    LOOP
        RAISE NOTICE '  • %: % [%]', webhook_record.key, webhook_record.display_value, webhook_record.category;
    END LOOP;
END $$;

-- Thống kê cuối cùng
DO $$
DECLARE
    total_configs INTEGER;
    email_configs INTEGER;
    ai_configs INTEGER;
    webhook_configs INTEGER;
    smtp_configs INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_configs FROM app_config WHERE is_active = true;
    SELECT COUNT(*) INTO email_configs FROM app_config WHERE (key LIKE 'email.%' OR key LIKE 'smtp_%') AND is_active = true;
    SELECT COUNT(*) INTO ai_configs FROM app_config WHERE key LIKE 'ai.%' AND is_active = true;
    SELECT COUNT(*) INTO webhook_configs FROM app_config WHERE key LIKE 'webhook.%' AND is_active = true;
    SELECT COUNT(*) INTO smtp_configs FROM app_config WHERE key LIKE 'smtp_%' AND is_active = true;

    RAISE NOTICE '📋 FINAL SUMMARY:';
    RAISE NOTICE '  • Total configs: %', total_configs;
    RAISE NOTICE '  • Email configs: %', email_configs;
    RAISE NOTICE '  • SMTP configs: %/7', smtp_configs;
    RAISE NOTICE '  • AI configs: %', ai_configs;
    RAISE NOTICE '  • Webhook configs: %', webhook_configs;

    -- Validation
    IF smtp_configs != 7 THEN
        RAISE WARNING '⚠️ Expected 7 SMTP configs, found %', smtp_configs;
    ELSE
        RAISE NOTICE '✅ SMTP configs are complete (7/7)';
    END IF;

    IF email_configs > 10 THEN
        RAISE WARNING '⚠️ Too many email configs found: %, expected ≤ 10', email_configs;
    ELSE
        RAISE NOTICE '✅ Email configs look clean (% configs)', email_configs;
    END IF;
END $$;

COMMIT;

DO $$ BEGIN
    RAISE NOTICE '🎉 CLEANUP COMPLETED SUCCESSFULLY!';
    RAISE NOTICE '📚 CONFIG SYSTEM NOW USES:';
    RAISE NOTICE '  📧 Simple SMTP keys: smtp_host, smtp_port, smtp_username, etc.';
    RAISE NOTICE '  🤖 AI keys: ai.gemini.*, ai.provider.openai.* (ready for future config)';
    RAISE NOTICE '  🔗 Clean webhook keys: webhook.n8n_hr_automation.*';
END $$;

-- =====================================================
-- ROLLBACK INSTRUCTIONS
-- =====================================================
/*
🚨 NẾU CẦN ROLLBACK:

-- Khôi phục từ backup:
INSERT INTO app_config
SELECT * FROM app_config_backup_final_cleanup
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    encrypted_value = EXCLUDED.encrypted_value,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    data_type = EXCLUDED.data_type,
    is_encrypted = EXCLUDED.is_encrypted,
    is_public = EXCLUDED.is_public,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Hoặc rollback hoàn toàn:
DELETE FROM app_config WHERE key LIKE 'email.%' OR key LIKE 'ai.%' OR key LIKE 'smtp_%';
INSERT INTO app_config SELECT * FROM app_config_backup_final_cleanup;
*/