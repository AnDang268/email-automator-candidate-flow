-- ============================================
-- BẬT AUTO MODE NHANH - Copy & Run trong Supabase SQL Editor
-- ============================================

-- Bật Auto Mode
UPDATE ai_mapping_config
SET 
    auto_trigger = true,
    min_ocr_confidence = 60,
    max_text_length = 50000,
    updated_at = now()
WHERE enabled = true;

-- Verify kết quả
SELECT 
    name,
    enabled as "Bật",
    auto_trigger as "Tự động",
    min_ocr_confidence as "Ngưỡng OCR %",
    max_text_length as "Max text",
    CASE 
        WHEN auto_trigger = true THEN '✅ AUTO MODE ĐANG BẬT'
        ELSE '⚠️ Manual Mode'
    END as "Trạng thái"
FROM ai_mapping_config
WHERE enabled = true;
