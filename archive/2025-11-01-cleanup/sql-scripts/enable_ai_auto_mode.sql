-- ============================================
-- BẬT CHẾ ĐỘ AI TỰ ĐỘNG (Auto Mode)
-- ============================================
-- 
-- Script này sẽ:
-- 1. Bật auto_trigger trong ai_mapping_config
-- 2. Set các ngưỡng phù hợp
-- 3. Kích hoạt AI tự động cho mọi file PDF import
--
-- Chạy script này trong Supabase SQL Editor:
-- https://supabase.com/dashboard/project/YOUR_PROJECT/sql
-- ============================================

-- Bước 1: Kiểm tra cấu hình hiện tại
SELECT 
    name,
    enabled,
    auto_trigger,
    min_ocr_confidence,
    max_text_length,
    updated_at
FROM ai_mapping_config
WHERE enabled = true;

-- Bước 2: BẬT AUTO MODE
UPDATE ai_mapping_config
SET 
    auto_trigger = true,                    -- ✅ Bật tự động
    min_ocr_confidence = 60,                -- Ngưỡng OCR tối thiểu 60%
    max_text_length = 50000,                -- Giới hạn text 50K ký tự
    trigger_conditions = jsonb_build_object(
        'min_confidence', 60,
        'max_length', 50000,
        'enabled_file_types', ARRAY['pdf', 'docx'],
        'auto_mode', true
    ),
    updated_at = now()
WHERE enabled = true;

-- Bước 3: Verify kết quả
SELECT 
    name,
    enabled,
    auto_trigger as "🤖 Tự động",
    min_ocr_confidence as "Ngưỡng OCR %",
    max_text_length as "Max text length",
    CASE 
        WHEN auto_trigger = true THEN '✅ CHẾ ĐỘ TỰ ĐỘNG ĐANG BẬT'
        ELSE '⚠️ Vẫn chế độ Manual'
    END as "Trạng thái"
FROM ai_mapping_config
WHERE enabled = true;

-- ============================================
-- KẾT QUẢ MONG ĐỢI:
-- ============================================
-- 🤖 Tự động: true
-- Ngưỡng OCR %: 60
-- Max text length: 50000
-- Trạng thái: ✅ CHẾ ĐỘ TỰ ĐỘNG ĐANG BẬT
-- ============================================

-- ============================================
-- TẮT LẠI CHẾ ĐỘ TỰ ĐỘNG (nếu cần):
-- ============================================
-- UPDATE ai_mapping_config
-- SET auto_trigger = false
-- WHERE enabled = true;
-- ============================================
