# 🚀 QUICK START - OCR & AI Mapping Configuration

## ⚡ Triển khai nhanh trong 5 phút

### Bước 1: Run Migrations (2 phút)
```bash
cd supabase/migrations

# Migration 1: OCR Config
psql -U postgres -d your_database -f 20250114000000_insert_ocr_providers_appconfig.sql

# Migration 2: AI Mapping Config
psql -U postgres -d your_database -f 20250114010000_insert_ai_mapping_config.sql
```

**Hoặc qua Supabase Dashboard**:
1. Vào SQL Editor
2. Copy paste nội dung 2 files migration
3. Run

---

### Bước 2: Verify Migrations (30 giây)
```sql
-- Check OCR config
SELECT key, jsonb_array_length(value->'providers') as num_providers
FROM app_config 
WHERE key = 'ocr_providers_list';
-- Expected: 1 row, num_providers = 3

-- Check AI Mapping config
SELECT config_name, enabled, 
       jsonb_object_keys(field_mappings) as tables
FROM ai_mapping_config 
WHERE config_name = 'CV Import - Auto Mapping';
-- Expected: 2 rows (candidates, candidate_profiles)
```

---

### Bước 3: Test UI (1 phút)
1. Login as Admin
2. Go to **Admin Dashboard**
3. Click **OCR Tab**
4. Scroll down → See:
   - ✅ OCR Configuration Panel
   - ✅ AI Mapping Configuration Panel
   - ✅ Quản lý cấu hình OCR (table with 3 providers)

---

### Bước 4: Test Import CV (1.5 phút)
1. Go to import page
2. Upload file: `test-cv.pdf`
3. Watch console:
   ```
   🎯 OCR extraction...
   ✅ Text extracted
   🤖 AI mapping...
   ✅ Fields mapped
   💾 Database insert...
   ✅ Done!
   ```

---

## 📋 Default Settings (Ra khỏi hộp)

### OCR Config
```
✅ Tesseract.js    - Enabled (DEFAULT)
⚪ OCR.space      - Disabled (need API key)
⚪ Google Vision  - Disabled (need API key)
```

### AI Mapping Config
```
✅ Enabled: true
✅ Confidence: 70%
✅ Fallback: enabled
✅ Provider: auto (will use active AI provider)
```

---

## 🎯 Common Actions

### Enable OCR.space (Cloud OCR)
```sql
-- 1. Update config
UPDATE app_config
SET value = jsonb_set(
  value,
  '{providers,1,enabled}',
  'true'::jsonb
)
WHERE key = 'ocr_providers_list';

-- 2. Add API key
UPDATE app_config
SET value = jsonb_set(
  value,
  '{providers,1,config,apiKey}',
  '"YOUR_API_KEY_HERE"'::jsonb
)
WHERE key = 'ocr_providers_list';
```

**Hoặc qua UI**:
1. Admin → OCR Tab → Quản lý cấu hình OCR
2. Find "OCR.space API"
3. Click Edit → Enter API key
4. Toggle Enable

---

### Disable AI Mapping (Save Cost)
```sql
UPDATE ai_mapping_config
SET enabled = false
WHERE config_name = 'CV Import - Auto Mapping';
```

**Hoặc qua UI**:
1. Admin → OCR Tab → AI Mapping Configuration
2. Toggle Off

---

### Check Statistics
```sql
-- OCR stats
SELECT 
  jsonb_array_elements(value->'providers')->>'display_name' as provider,
  (jsonb_array_elements(value->'providers')->>'total_requests')::int as requests,
  (jsonb_array_elements(value->'providers')->>'success_rate')::float as success_rate
FROM app_config
WHERE key = 'ocr_providers_list';

-- AI Mapping stats
SELECT 
  config_name,
  total_mappings,
  successful_mappings,
  ROUND((successful_mappings::float / NULLIF(total_mappings, 0) * 100), 2) as success_rate
FROM ai_mapping_config;
```

---

## 🐛 Troubleshooting

### Problem: Migration fails
**Solution**: Check if table exists
```sql
SELECT tablename FROM pg_tables WHERE tablename IN ('app_config', 'ai_mapping_config');
```

### Problem: No providers showing
**Solution**: Re-run OCR migration
```bash
psql -f 20250114000000_insert_ocr_providers_appconfig.sql
```

### Problem: AI mapping not working
**Check**:
1. Config enabled? `SELECT enabled FROM ai_mapping_config;`
2. AI provider has API key?
3. Check logs in console

---

## 📚 Full Documentation

- **Quick Start**: `QUICK_START.md` (this file)
- **Complete Summary**: `FINAL_SUMMARY_OCR_AI_MAPPING.md`
- **OCR Guide (VI)**: `docs/HUONG_DAN_OCR_CONFIG_VI.md`
- **AI Mapping Guide (VI)**: `docs/AI_MAPPING_CONFIG_GUIDE_VI.md`
- **Comparison**: `docs/OCR_VS_AI_MAPPING_COMPARISON.md`

---

## ✅ Done!

Bây giờ hệ thống đã sẵn sàng:
- ✅ OCR extraction (3 providers to choose)
- ✅ AI mapping (20 fields auto-mapped)
- ✅ Database insert (candidates + profiles)
- ✅ Statistics tracking

**Happy importing CVs! 🎉**
