# 🤖 Hướng dẫn AI Mapping Config - Tự động mapping CV vào Database

## 📋 Tổng quan

AI Mapping Config giúp **tự động trích xuất và mapping dữ liệu từ CV** vào các bảng database bằng AI thay vì regex patterns cố định.

---

## 🎯 Lợi ích

### ❌ Trước (Rule-based)
```typescript
// Dùng regex cố định
const name = text.match(/(?:Họ và tên|Name)[:\s]+([A-Z][a-z]+)/);
const email = text.match(/[a-z]+@[a-z]+\.[a-z]+/);
// → Dễ miss data, không linh hoạt
```

### ✅ Sau (AI-powered)
```typescript
// AI hiểu ngữ cảnh, trích xuất thông minh
const result = await aiProvider.extract(cvText, mappingConfig);
// → Chính xác hơn, linh hoạt với nhiều format CV
```

---

## 🗄️ Cấu trúc Mapping

### 1. Candidates Table (Thông tin cơ bản)
```json
{
  "full_name": "Nguyễn Văn An",      // Required
  "email": "nguyenvanan@gmail.com",  // Required
  "phone": "0912345678",
  "address": "123 Nguyễn Huệ, Q1, HCM",
  "linkedin_url": "linkedin.com/in/nguyenvanan",
  "gender": "Male"
}
```

### 2. Candidate Profiles Table (Thông tin chi tiết)
```json
{
  "birthday": "1995-03-15",
  "marital_status": "Single",
  "nationality": "Vietnamese",
  "salary_expectation_low": 15000000,
  "salary_expectation_high": 20000000,
  "experience_years": 5,
  "career_level": "senior",
  "job_type": "full_time",
  "preferred_location": "TP. HCM",
  "preferred_industries": "IT, Finance",
  "career_objectives": "...",
  "language_skills": {
    "English": "Fluent",
    "IELTS": 7.5
  },
  "certs": [
    "AWS Certified Solutions Architect - 2023",
    "IELTS 7.5 - 2022"
  ],
  "education": [
    {
      "school": "ĐH Bách Khoa TP.HCM",
      "degree": "Bachelor",
      "major": "Computer Science",
      "year_graduated": 2020
    }
  ]
}
```

---

## 🚀 Cách triển khai

### Bước 1: Chạy migration
```bash
# Trong Supabase SQL Editor hoặc psql
psql -d your_database -f supabase/migrations/20250114010000_insert_ai_mapping_config.sql
```

### Bước 2: Kiểm tra config đã tạo
```sql
SELECT 
  config_name, 
  enabled,
  jsonb_pretty(field_mappings->'candidates') as candidates_mapping,
  jsonb_pretty(field_mappings->'candidate_profiles') as profiles_mapping
FROM ai_mapping_config 
WHERE config_name = 'CV Import - Auto Mapping';
```

### Bước 3: Test trong UI
1. Vào **Admin Dashboard → OCR Tab**
2. Thấy panel **"AI Mapping Configuration"**
3. Toggle **Bật/Tắt** AI mapping
4. Xem thống kê usage

---

## ⚙️ Cấu hình chi tiết

### Field Mappings Structure

Mỗi field có cấu trúc:
```json
{
  "field_name": {
    "source_fields": ["name", "fullName", "họ_tên"],     // Tên field có thể có trong CV
    "ai_prompt": "Extract full name...",                  // Hướng dẫn cho AI
    "required": true/false,                                // Bắt buộc?
    "type": "string|integer|numeric|date|enum|jsonb",     // Kiểu dữ liệu
    "validation": "email_format|phone_format|...",        // Validate
    "max_length": 255,                                    // Giới hạn độ dài
    "enum_values": ["value1", "value2"],                  // Giá trị cho phép (nếu enum)
    "default_value": "...",                               // Giá trị mặc định
    "example": "...",                                     // Ví dụ
    "fallback_regex": "...",                              // Regex dự phòng nếu AI fail
    "schema": {...}                                       // Schema cho JSONB
  }
}
```

---

## 🤖 AI Prompts

### System Prompt
Hướng dẫn tổng quan cho AI về cách extract CV:
- Extract EXACTLY như trong CV
- Format dates: YYYY-MM-DD
- Numbers: Bỏ dấu phẩy, ký hiệu tiền tệ
- JSON: Valid structure
- Null nếu không tìm thấy
- Conservative: Chỉ extract nếu confident >70%

### Extraction Prompt Template
Template có placeholders:
- `{{cv_text}}` - Nội dung CV
- `{{field_list}}` - Danh sách fields cần extract

AI sẽ trả về JSON object với extracted data.

---

## 🎯 Trigger Conditions

```json
{
  "enable_ai_mapping": true,                  // Bật/tắt AI mapping
  "min_confidence_score": 0.7,                // Confidence tối thiểu (70%)
  "fallback_to_regex": true,                  // Dùng regex nếu AI fail
  "required_fields": ["full_name", "email"],  // Fields bắt buộc
  "skip_if_all_fields_empty": true,          // Bỏ qua nếu không extract được gì
  "auto_validate_after_extraction": true,     // Tự động validate
  "retry_on_failure": true,                   // Retry nếu fail
  "max_retries": 2                            // Số lần retry tối đa
}
```

---

## ✅ Validation Rules

### Email
```json
{
  "regex": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
  "error_message": "Invalid email format"
}
```

### Phone (Vietnamese)
```json
{
  "regex": "^(\\+84|0)\\d{9,10}$",
  "error_message": "Invalid Vietnamese phone number"
}
```

### Birthday
```json
{
  "regex": "^\\d{4}-\\d{2}-\\d{2}$",
  "min_year": 1950,
  "max_year": 2010,
  "error_message": "Invalid date or unrealistic birth year"
}
```

### Salary
```json
{
  "min_value": 1000000,
  "max_value": 100000000,
  "error_message": "Salary must be 1M-100M VND"
}
```

### Experience Years
```json
{
  "min_value": 0,
  "max_value": 50,
  "error_message": "Experience 0-50 years"
}
```

### Enums
```json
{
  "career_level": ["entry_level", "junior", "mid_level", "senior", "manager", "director", "executive"],
  "job_type": ["full_time", "part_time", "contract", "freelance", "internship"],
  "marital_status": ["Single", "Married", "Divorced", "Widowed"],
  "gender": ["Male", "Female", "Other"]
}
```

---

## 🔄 Fallback Strategy

Khi AI extraction fail:

```json
{
  "use_regex_fallback": true,          // Dùng regex patterns
  "use_filename_fallback": true,       // Extract từ tên file (CV_NguyenVanAn.pdf)
  "use_default_values": true,          // Dùng giá trị mặc định
  "skip_field_on_low_confidence": true,// Bỏ qua field nếu confidence thấp
  "min_fallback_confidence": 0.5       // Confidence tối thiểu cho fallback
}
```

**Flow:**
1. AI extraction (confidence >70%)
2. Nếu fail → Regex fallback (confidence >50%)
3. Nếu fail → Filename fallback
4. Nếu fail → Default values
5. Nếu fail → null

---

## 🤖 AI Provider Settings

```json
{
  "preferred_provider": "auto",                // Tự động chọn provider
  "provider_priority": [                       // Thứ tự ưu tiên
    "openai",
    "anthropic",
    "google",
    "local"
  ],
  "model_preference": {
    "openai": "gpt-4o-mini",
    "anthropic": "claude-3-5-sonnet-20241022",
    "google": "gemini-1.5-flash"
  },
  "fallback_on_error": true,                   // Chuyển provider nếu lỗi
  "timeout_seconds": 30                        // Timeout
}
```

---

## 📊 Statistics Tracking

Hệ thống tự động track:
```sql
- total_mappings: Tổng số lần mapping
- successful_mappings: Số lần thành công
- failed_mappings: Số lần thất bại
- avg_confidence_score: Điểm confidence trung bình
- last_used_at: Lần dùng cuối cùng
```

Xem statistics:
```sql
SELECT 
  config_name,
  total_mappings,
  successful_mappings,
  failed_mappings,
  ROUND(avg_confidence_score * 100, 2) as confidence_percent,
  ROUND((successful_mappings::float / NULLIF(total_mappings, 0) * 100), 2) as success_rate_percent,
  last_used_at
FROM ai_mapping_config
WHERE config_name = 'CV Import - Auto Mapping';
```

---

## 🧪 Test Flow

### 1. Upload CV PDF
```typescript
// User uploads CV file
const file = new File([...], 'CV_NguyenVanAn.pdf');
```

### 2. OCR Extract Text
```typescript
// OCR provider extracts text
const ocrText = await ocrProvider.extract(file);
// → "Họ và tên: Nguyễn Văn An\nEmail: nguyenvanan@gmail.com\n..."
```

### 3. AI Mapping
```typescript
// AI maps text to fields
const mappingConfig = await aiMappingConfigService.getActiveConfig();

if (mappingConfig.enabled) {
  const aiResult = await aiProvider.extractStructuredData(ocrText, {
    schema: mappingConfig.field_mappings,
    system_prompt: mappingConfig.system_prompt,
    extraction_prompt: mappingConfig.extraction_prompt_template
  });
  
  // Result:
  {
    "candidates": {
      "full_name": "Nguyễn Văn An",
      "email": "nguyenvanan@gmail.com",
      "phone": "0912345678"
    },
    "candidate_profiles": {
      "experience_years": 5,
      "career_level": "senior",
      "language_skills": {"English": "Fluent", "IELTS": 7.5}
    }
  }
}
```

### 4. Validation
```typescript
// Validate extracted data
const validationResult = validateExtractedData(
  aiResult, 
  mappingConfig.validation_rules
);

if (!validationResult.valid) {
  // Apply fallback strategy
  aiResult = applyFallback(ocrText, mappingConfig.fallback_strategy);
}
```

### 5. Insert to Database
```typescript
// Insert candidate
const { data: candidate } = await supabase
  .from('candidates')
  .insert(aiResult.candidates)
  .select()
  .single();

// Insert candidate_profile
await supabase
  .from('candidate_profiles')
  .insert({
    candidate_id: candidate.id,
    ...aiResult.candidate_profiles
  });

// Update statistics
await aiMappingConfigService.updateStats(
  configId,
  success: true,
  confidence: aiResult.confidence
);
```

---

## 🎨 UI Integration

### AIMappingConfigPanel Component

Trong **SystemAdmin → OCR Tab**:

```tsx
<AIMappingConfigPanel />
```

Features:
- ✅ Toggle enable/disable AI mapping
- ✅ Xem field mappings (candidates, profiles)
- ✅ Xem statistics (success rate, confidence)
- ✅ Last used timestamp

---

## 🔧 Customize Config

### Cách thêm field mới

```sql
UPDATE ai_mapping_config
SET field_mappings = jsonb_set(
  field_mappings,
  '{candidate_profiles,new_field_name}',
  '{
    "ai_prompt": "Extract new field...",
    "required": false,
    "type": "string"
  }'::jsonb
)
WHERE config_name = 'CV Import - Auto Mapping';
```

### Cách sửa validation rule

```sql
UPDATE ai_mapping_config
SET validation_rules = jsonb_set(
  validation_rules,
  '{email,regex}',
  '"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"'::jsonb
)
WHERE config_name = 'CV Import - Auto Mapping';
```

### Cách thay đổi AI provider

```sql
UPDATE ai_mapping_config
SET ai_provider_preference = jsonb_set(
  ai_provider_preference,
  '{preferred_provider}',
  '"openai"'::jsonb
)
WHERE config_name = 'CV Import - Auto Mapping';
```

---

## 🐛 Troubleshooting

### Issue: AI không extract được data
**Check:**
1. AI provider có API key?
2. Confidence score có đủ cao (>70%)?
3. CV text có đủ clean?

**Solution:**
```sql
-- Giảm confidence threshold
UPDATE ai_mapping_config
SET trigger_conditions = jsonb_set(
  trigger_conditions,
  '{min_confidence_score}',
  '0.5'::jsonb
)
WHERE config_name = 'CV Import - Auto Mapping';
```

### Issue: Validation fail
**Check:**
```sql
SELECT validation_rules 
FROM ai_mapping_config 
WHERE config_name = 'CV Import - Auto Mapping';
```

**Solution:** Điều chỉnh regex hoặc min/max values

### Issue: AI quá chậm
**Solution:**
```sql
-- Giảm timeout hoặc chuyển sang model nhẹ hơn
UPDATE ai_mapping_config
SET ai_provider_preference = jsonb_set(
  ai_provider_preference,
  '{model_preference,openai}',
  '"gpt-3.5-turbo"'::jsonb -- Thay vì gpt-4
)
WHERE config_name = 'CV Import - Auto Mapping';
```

---

## 📈 Performance Tips

### 1. Cache Results
- Lưu cache AI extraction results
- Không cần extract lại nếu CV đã process

### 2. Batch Processing
- Process nhiều CVs cùng lúc
- Gọi AI API batch thay vì từng file

### 3. Smart Fallback
- Dùng regex cho các fields đơn giản (email, phone)
- Chỉ dùng AI cho complex fields (education, experience)

---

## ✅ Best Practices

1. **Always validate** extracted data before insert
2. **Monitor statistics** để track success rate
3. **Update prompts** nếu thấy AI extract sai pattern
4. **Test với nhiều format CV** (Vietnamese/English, different layouts)
5. **Keep fallback enabled** để đảm bảo luôn có data

---

## 🎓 Examples

### Ví dụ CV Input
```
HỒ SƠ ỨNG VIÊN

Họ và tên: Nguyễn Văn An
Ngày sinh: 15/03/1995
Email: nguyenvanan@gmail.com
Điện thoại: 0912345678
Địa chỉ: 123 Nguyễn Huệ, Quận 1, TP.HCM

KINH NGHIỆM LÀM VIỆC:
- Senior Developer tại ABC Company (2020-2025)
- Developer tại XYZ Corp (2018-2020)

HỌC VẤN:
- Đại học Bách Khoa TP.HCM (2014-2018)
  Ngành: Khoa học máy tính

NGOẠI NGỮ:
- Tiếng Anh: Fluent
- IELTS: 7.5

CHỨNG CHỈ:
- AWS Certified Solutions Architect (2023)
- PMP (2022)
```

### AI Extraction Result
```json
{
  "candidates": {
    "full_name": "Nguyễn Văn An",
    "email": "nguyenvanan@gmail.com",
    "phone": "0912345678",
    "address": "123 Nguyễn Huệ, Quận 1, TP.HCM",
    "gender": "Male"
  },
  "candidate_profiles": {
    "birthday": "1995-03-15",
    "nationality": "Vietnamese",
    "experience_years": 7,
    "career_level": "senior",
    "job_type": "full_time",
    "language_skills": {
      "English": "Fluent",
      "IELTS": 7.5
    },
    "certs": [
      "AWS Certified Solutions Architect - 2023",
      "PMP - 2022"
    ],
    "education": [
      {
        "school": "Đại học Bách Khoa TP.HCM",
        "degree": "Bachelor",
        "major": "Khoa học máy tính",
        "year_graduated": 2018
      }
    ]
  },
  "confidence": 0.92
}
```

---

## 📚 Related Documentation

- **Database Schema**: `supabase/migrations/20250130000000_initial_schema.sql`
- **Candidate Profiles**: `supabase/migrations/20250201020000_create_candidate_profiles_table.sql`
- **AI Mapping Service**: `src/services/aiMappingConfigService.ts`
- **UI Component**: `src/components/AIMappingConfigPanel.tsx`

---

**Tác giả**: GitHub Copilot  
**Ngày**: 14/01/2025  
**Trạng thái**: ✅ Hoàn thành - Sẵn sàng deploy
