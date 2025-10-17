# 📘 OCR & AI Mapping Complete Guide

> **Tài liệu chính thức** - Hướng dẫn đầy đủ về hệ thống OCR và AI Mapping

**Date**: October 14, 2025  
**Status**: ✅ Production Ready

---

## 📑 Mục Lục

1. [Tổng Quan Hệ Thống](#tổng-quan-hệ-thống)
2. [OCR Configuration](#ocr-configuration)
3. [AI Mapping Configuration](#ai-mapping-configuration)
4. [Database Schema](#database-schema)
5. [Cách Sử Dụng](#cách-sử-dụng)
6. [Troubleshooting](#troubleshooting)

---

## 🎯 Tổng Quan Hệ Thống

### Kiến Trúc

```
CV Upload → OCR (Extract Text) → AI Mapping (Structure Data) → Database
```

### Pattern: app_config Table

Tất cả configs đều lưu trong table **`app_config`** với cấu trúc key-value:

| Key | Description |
|-----|-------------|
| `ocr_providers_list` | Cấu hình OCR providers |
| `ai_providers_list` | Cấu hình AI providers |
| `email_smtp_configs` | Cấu hình Email SMTP |

**Tại sao dùng `app_config`?**
- ✅ Tập trung quản lý
- ✅ Không cần tạo nhiều tables
- ✅ Flexible với JSONB
- ✅ Dễ mở rộng

---

## 🔍 OCR Configuration

### Database Structure

```sql
-- Query OCR providers
SELECT value->'providers' as providers
FROM app_config
WHERE key = 'ocr_providers_list';
```

### OCR Providers

```json
{
  "providers": [
    {
      "id": "tesseract",
      "name": "Tesseract.js",
      "type": "free",
      "enabled": true,
      "isDefault": true,
      "description": "Free, runs locally in browser"
    },
    {
      "id": "ocrspace",
      "name": "OCR.space API",
      "type": "api",
      "enabled": false,
      "apiKey": "",
      "description": "Free tier: 500 requests/month"
    },
    {
      "id": "google-vision",
      "name": "Google Cloud Vision",
      "type": "api",
      "enabled": false,
      "apiKey": "",
      "description": "Paid service, high accuracy"
    }
  ]
}
```

### Service Code

**File**: `src/services/ocrAppConfigService.ts`

```typescript
export class OCRConfigAppService {
  private static CONFIG_KEY = 'ocr_providers_list';
  
  static async getProviders(): Promise<OCRProvider[]> {
    const { data } = await supabase
      .from('app_config')  // ✅ ĐÚNG TABLE
      .select('*')
      .eq('key', this.CONFIG_KEY)
      .maybeSingle();
    
    return data?.value?.providers || [];
  }
  
  static async saveProviders(providers: OCRProvider[]): Promise<void> {
    await supabase
      .from('app_config')
      .upsert({
        key: this.CONFIG_KEY,
        value: { providers },
        updated_at: new Date().toISOString()
      });
  }
}
```

### UI Component

**File**: `src/components/OCRConfigManagerSimple.tsx`

Features:
- ✅ View all OCR providers
- ✅ Enable/Disable providers
- ✅ Set default provider
- ✅ Edit provider settings
- ✅ Test connection

---

## 🤖 AI Mapping Configuration

### Database Structure

```sql
-- Table: ai_mapping_config
CREATE TABLE ai_mapping_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_name TEXT NOT NULL,
    enabled BOOLEAN DEFAULT true,
    field_mappings JSONB NOT NULL,  -- 20 fields mapping
    system_prompt TEXT,
    validation_rules JSONB,
    fallback_strategy TEXT,
    ai_provider_preference TEXT[],
    total_mappings INTEGER DEFAULT 0,
    successful_mappings INTEGER DEFAULT 0,
    avg_confidence_score NUMERIC(5,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 20 Field Mappings

#### Từ `candidates` table (6 fields):
1. `full_name` - Họ và tên
2. `email` - Email liên hệ
3. `phone_number` - Số điện thoại
4. `current_address` - Địa chỉ hiện tại
5. `nationality` - Quốc tịch
6. `preferred_locations` - Địa điểm mong muốn

#### Từ `candidate_profiles` table (14 fields):
1. `date_of_birth` - Ngày sinh
2. `gender` - Giới tính
3. `marital_status` - Tình trạng hôn nhân
4. `highest_education` - Học vấn cao nhất
5. `years_of_experience` - Số năm kinh nghiệm
6. `current_job_title` - Chức danh hiện tại
7. `current_company` - Công ty hiện tại
8. `current_salary` - Lương hiện tại
9. `expected_salary` - Lương mong muốn
10. `notice_period` - Thời gian báo trước
11. `key_skills` - Kỹ năng chính
12. `certifications` - Chứng chỉ
13. `languages` - Ngôn ngữ
14. `linkedin_url` - LinkedIn profile

### Migration File

**File**: `supabase/migrations/20251014010000_create_ai_mapping_config.sql`

```sql
-- Insert default config
INSERT INTO ai_mapping_config (
    config_name,
    enabled,
    field_mappings,
    system_prompt,
    ai_provider_preference
) VALUES (
    'Default CV Mapping Config',
    true,
    '{
        "candidates_table": [...],
        "candidate_profiles_table": [...]
    }',
    'Extract structured data from CV...',
    ARRAY['claude-3-5-sonnet', 'gpt-4o']
);
```

### Service Code

**File**: `src/services/aiMappingConfigService.ts`

```typescript
export class AIMappingConfigService {
  static async getActiveConfig(): Promise<AIMappingConfig | null> {
    const { data } = await supabase
      .from('ai_mapping_config')
      .select('*')
      .eq('enabled', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    return data;
  }
}
```

### UI Component

**File**: `src/components/AIMappingConfigPanel.tsx`

Features:
- ✅ View 20 field mappings
- ✅ Edit field extraction rules
- ✅ Configure AI prompts
- ✅ Set validation rules
- ✅ Test mapping with sample CV

---

## 💾 Database Schema

### Migration Files

#### 1. OCR Providers
```bash
supabase/migrations/20250114000000_insert_ocr_providers_appconfig.sql
```

#### 2. AI Mapping
```bash
supabase/migrations/20251014010000_create_ai_mapping_config.sql
```

### Run Migrations

```bash
# Local development
npm run db:reset

# Production
# Go to Supabase Dashboard → SQL Editor → Run migration
```

### Verify Data

```sql
-- Check OCR providers
SELECT key, jsonb_array_length(value->'providers') as provider_count
FROM app_config 
WHERE key = 'ocr_providers_list';
-- Expected: provider_count = 3

-- Check AI mapping
SELECT config_name, enabled, 
       jsonb_array_length(field_mappings->'candidates_table') as candidates_fields,
       jsonb_array_length(field_mappings->'candidate_profiles_table') as profile_fields
FROM ai_mapping_config;
-- Expected: candidates_fields = 6, profile_fields = 14
```

---

## 🚀 Cách Sử Dụng

### 1. Configure OCR Providers

1. Vào **System Admin** → **OCR** tab
2. Xem danh sách 3 providers
3. Enable provider bạn muốn dùng
4. Set provider làm default
5. Click **Save Changes**

### 2. Configure AI Mapping

1. Vào **System Admin** → **AI Mapping** tab
2. Xem 20 fields mapping
3. Edit extraction rules nếu cần
4. Configure AI prompt
5. Set validation rules
6. Click **Save Configuration**

### 3. Test Full Flow

1. Upload CV (PDF/Image)
2. OCR sẽ extract text
3. AI sẽ map text → 20 fields
4. Data được lưu vào `candidates` + `candidate_profiles`

### 4. Monitor Performance

```typescript
// Check AI mapping statistics
const stats = await supabase
  .from('ai_mapping_config')
  .select('total_mappings, successful_mappings, avg_confidence_score')
  .single();

console.log(`Success rate: ${stats.successful_mappings / stats.total_mappings * 100}%`);
console.log(`Avg confidence: ${stats.avg_confidence_score}%`);
```

---

## 🔧 Troubleshooting

### Issue 1: "Could not find table 'ocr_configs'"

**Nguyên nhân**: Code cũ query sai table

**Giải pháp**: ✅ Đã fix - Chỉ dùng `app_config` table

**Verify**:
```typescript
// ĐÚNG ✅
const { data } = await supabase
  .from('app_config')  // Correct
  .eq('key', 'ocr_providers_list');

// SAI ❌
const { data } = await supabase
  .from('ocr_configs')  // Wrong - table doesn't exist
  .select('*');
```

### Issue 2: Providers không hiển thị trên UI

**Checklist**:
1. ✅ Migration đã chạy chưa?
   ```sql
   SELECT * FROM app_config WHERE key = 'ocr_providers_list';
   ```

2. ✅ Dev server đã restart chưa?
   ```bash
   Ctrl+C
   npm run dev
   ```

3. ✅ Browser đã hard refresh chưa?
   ```
   Ctrl+Shift+R
   ```

4. ✅ Check console có errors không?

### Issue 3: AI Mapping không extract được

**Debug steps**:
1. Check AI provider có enabled không?
2. Check API keys có đúng không?
3. Xem logs trong console
4. Test với sample CV đơn giản
5. Verify field mappings có đúng không?

### Issue 4: Low confidence score

**Giải pháp**:
1. Cải thiện system prompt
2. Thêm validation rules
3. Dùng AI provider tốt hơn (Claude > GPT-4)
4. Thêm examples vào prompt

---

## 📚 Related Files

### Services
- `src/services/ocrAppConfigService.ts` - OCR config service ✅
- `src/services/aiMappingConfigService.ts` - AI mapping service ✅
- `src/services/aiConfigService.ts` - AI provider configs ✅

### Components
- `src/components/OCRConfigManagerSimple.tsx` - OCR UI ✅
- `src/components/OCRDebugPanel.tsx` - Debug panel ✅
- `src/components/AIMappingConfigPanel.tsx` - AI Mapping UI ✅

### Migrations
- `supabase/migrations/20250114000000_insert_ocr_providers_appconfig.sql` ✅
- `supabase/migrations/20251014010000_create_ai_mapping_config.sql` ✅

### Tests
- `supabase/migrations/test-ai-mapping-migration.sql` - Verify queries ✅

---

## 🎉 Kết Luận

Hệ thống OCR + AI Mapping đã hoàn thiện với:

✅ **OCR**: 3 providers (Tesseract, OCR.space, Google Vision)  
✅ **AI Mapping**: 20 fields auto-extraction  
✅ **Database**: Consistent `app_config` pattern  
✅ **UI**: Full CRUD operations  
✅ **Documentation**: Complete guide  

**Next Steps**:
1. Test với CV thực tế
2. Monitor performance metrics
3. Fine-tune AI prompts
4. Optimize confidence scores

---

**Questions?** Check console logs hoặc SQL Editor trong Supabase Dashboard.

**Last Updated**: October 14, 2025
