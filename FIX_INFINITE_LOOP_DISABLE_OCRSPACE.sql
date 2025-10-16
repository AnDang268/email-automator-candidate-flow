-- ============================================================================
-- FIX: Vòng lặp vô hạn do OCR.space enabled nhưng không có API key
-- ============================================================================
-- Vấn đề: OCR.space provider đang enabled trong database nhưng thiếu API key
-- Kết quả: Vòng lặp cứ thử OCR.space → fail → retry → fail → spam console
-- Giải pháp: DISABLE OCR.space cho đến khi add API key

-- Step 1: Check current configuration
SELECT 
  key,
  value->'providers' as providers
FROM app_config
WHERE key = 'ocr_providers_list';

-- Step 2: DISABLE OCR.space provider (no API key)
UPDATE app_config
SET value = jsonb_set(
  value,
  '{providers}',
  (
    SELECT jsonb_agg(
      CASE 
        WHEN elem->>'id' IN ('ocr_space', 'ocrspace') THEN
          jsonb_set(
            jsonb_set(elem, '{enabled}', 'false'),
            '{config}', '{"apiKey": ""}'::jsonb
          )
        ELSE elem
      END
    )
    FROM jsonb_array_elements(value->'providers') elem
  )
)
WHERE key = 'ocr_providers_list';

-- Step 3: Verify only Tesseract is enabled now
SELECT 
  elem->>'id' as provider_id,
  elem->>'display_name' as name,
  elem->>'enabled' as enabled,
  elem->'config'->>'apiKey' as has_api_key
FROM app_config,
     jsonb_array_elements(value->'providers') elem
WHERE key = 'ocr_providers_list'
ORDER BY (elem->>'priority')::int DESC;

-- Expected result:
-- ✅ tesseract: enabled=true, has_api_key=(null or empty) ← FREE, no key needed
-- ❌ ocr_space: enabled=false, has_api_key=empty ← DISABLED until key added
-- ❌ google_vision: enabled=false, has_api_key=empty ← DISABLED (no key)

-- ============================================================================
-- Sau khi chạy SQL này:
-- 1. Refresh browser (Ctrl + R)
-- 2. Upload PDF lại
-- 3. Console sẽ SẠCH, chỉ dùng Tesseract.js (free, client-side)
-- 4. KHÔNG CÒN vòng lặp vô hạn "OCR.space API key not configured"
-- ============================================================================

-- Để add API key sau này (nếu cần OCR.space):
-- UPDATE app_config
-- SET value = jsonb_set(
--   value,
--   '{providers}',
--   (
--     SELECT jsonb_agg(
--       CASE 
--         WHEN elem->>'id' IN ('ocr_space', 'ocrspace') THEN
--           jsonb_set(
--             jsonb_set(elem, '{enabled}', 'true'),
--             '{config}', '{"apiKey": "K87989264488957"}'::jsonb
--           )
--         ELSE elem
--       END
--     )
--     FROM jsonb_array_elements(value->'providers') elem
--   )
-- )
-- WHERE key = 'ocr_providers_list';
