# 📊 So sánh: OCR Config vs AI Mapping Config

## 🎯 Mục đích

| Aspect | OCR Config | AI Mapping Config |
|--------|-----------|-------------------|
| **Mục đích** | Chọn công cụ OCR để extract text từ image/PDF | Map text đã extract vào database fields |
| **Input** | Image/PDF file | Text string (từ OCR) |
| **Output** | Plain text | Structured JSON data |
| **Bảng sử dụng** | `app_config` | `ai_mapping_config` |
| **Key** | `ocr_providers_list` | Config record với ID |

---

## 🔄 Flow hoàn chỉnh

```
┌─────────────────────────────────────────────────────────────┐
│                     USER UPLOADS CV                          │
│                   (PDF/Image file)                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│               STEP 1: OCR EXTRACTION                         │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ OCR Config (app_config.ocr_providers_list)          │   │
│  │ ✅ Tesseract.js (FREE, local)                       │   │
│  │ ✅ OCR.space API (FREE 25k/month)                   │   │
│  │ ⚪ Google Vision (Paid)                             │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  Provider được chọn theo: priority + enabled                 │
│  Output: Plain text string                                   │
│                                                              │
│  Example:                                                    │
│  "Họ và tên: Nguyễn Văn An                                  │
│   Email: nguyenvanan@gmail.com                              │
│   Điện thoại: 0912345678                                    │
│   Kinh nghiệm: 5 năm làm Senior Developer..."               │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│            STEP 2: AI MAPPING (OPTIONAL)                     │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ AI Mapping Config (ai_mapping_config table)         │   │
│  │                                                      │   │
│  │ Field Mappings:                                      │   │
│  │ ├── candidates (6 fields)                           │   │
│  │ │   ├── full_name ✅ Required                       │   │
│  │ │   ├── email ✅ Required                           │   │
│  │ │   ├── phone                                       │   │
│  │ │   ├── address                                     │   │
│  │ │   ├── linkedin_url                                │   │
│  │ │   └── gender                                      │   │
│  │ │                                                    │   │
│  │ └── candidate_profiles (14 fields)                  │   │
│  │     ├── birthday                                     │   │
│  │     ├── experience_years                            │   │
│  │     ├── career_level                                │   │
│  │     ├── salary_expectation_low/high                 │   │
│  │     ├── language_skills (JSONB)                     │   │
│  │     ├── certs (JSONB)                               │   │
│  │     └── education (JSONB)                           │   │
│  │                                                      │   │
│  │ AI Prompts: Hướng dẫn AI cách extract               │   │
│  │ Validation: Email, phone, date formats              │   │
│  │ Fallback: Regex → Filename → Defaults               │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  Output: Structured JSON                                     │
│  {                                                           │
│    "candidates": {                                           │
│      "full_name": "Nguyễn Văn An",                          │
│      "email": "nguyenvanan@gmail.com",                      │
│      "phone": "0912345678"                                  │
│    },                                                        │
│    "candidate_profiles": {                                   │
│      "experience_years": 5,                                 │
│      "career_level": "senior"                               │
│    }                                                         │
│  }                                                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              STEP 3: DATABASE INSERT                         │
│                                                              │
│  INSERT INTO candidates (full_name, email, phone)           │
│  VALUES ('Nguyễn Văn An', 'nguyenvanan@...', '091...')     │
│  RETURNING id;                                              │
│                                                              │
│  INSERT INTO candidate_profiles (candidate_id, ...)         │
│  VALUES (...);                                              │
│                                                              │
│  INSERT INTO documents (file_id, candidate_id, ...)         │
│  VALUES (...);                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔀 Decision Flow

### Khi nào dùng OCR Config?
```
Câu hỏi: "Làm sao để đọc text từ file PDF/Image?"
→ Dùng OCR Config
→ Chọn: Tesseract / OCR.space / Google Vision
```

### Khi nào dùng AI Mapping Config?
```
Câu hỏi: "Làm sao để biết text nào là email, text nào là tên?"
→ Dùng AI Mapping Config
→ AI phân tích và map vào đúng fields
```

---

## 🎨 UI Location

### OCR Config
**Location**: `Admin Dashboard → OCR Tab → Quản lý cấu hình OCR`

**Component**: `OCRConfigManagerSimple`

**Chức năng**:
- Chọn OCR provider (Tesseract/OCR.space/Google Vision)
- Bật/tắt providers
- Nhập API keys
- Xem statistics (usage, success rate)

### AI Mapping Config
**Location**: `Admin Dashboard → OCR Tab → AI Mapping Configuration`

**Component**: `AIMappingConfigPanel`

**Chức năng**:
- Bật/tắt AI mapping
- Xem field mappings (candidates, profiles)
- Xem statistics (mapping success rate, confidence)
- Last used timestamp

---

## 📦 Database Storage

### OCR Config
```sql
-- Bảng: app_config
SELECT * FROM app_config WHERE key = 'ocr_providers_list';

-- Structure:
{
  "providers": [
    {
      "id": "tesseract",
      "enabled": true,
      "priority": 10,
      "config": { "language": "vie", ... }
    }
  ]
}
```

### AI Mapping Config
```sql
-- Bảng: ai_mapping_config
SELECT * FROM ai_mapping_config WHERE config_name = 'CV Import - Auto Mapping';

-- Structure:
{
  "field_mappings": {
    "candidates": { ... },
    "candidate_profiles": { ... }
  },
  "system_prompt": "...",
  "validation_rules": { ... }
}
```

---

## ⚙️ Configuration

### OCR Config - Example
```json
{
  "id": "ocr_space",
  "provider_name": "ocr_space",
  "display_name": "OCR.space API",
  "enabled": true,
  "config": {
    "apiKey": "K12345...",
    "endpoint": "https://api.ocr.space/parse/image",
    "language": "vie",
    "engine": "2"
  }
}
```

### AI Mapping Config - Example
```json
{
  "full_name": {
    "ai_prompt": "Extract full name of candidate",
    "required": true,
    "type": "string",
    "validation": "non_empty_string",
    "fallback_regex": "(?:Họ và tên|Name)[:\\s]+([A-Z]...)"
  }
}
```

---

## 🔄 Interaction

### Scenario 1: Chỉ dùng OCR (No AI Mapping)
```
PDF → OCR (Tesseract) → Text → Regex extraction → Database
                                 (VietnameseCVExtractor)
```

**Pros**: Nhanh, không cần API key AI  
**Cons**: Chỉ extract được basic fields, dễ miss data

### Scenario 2: OCR + AI Mapping
```
PDF → OCR (OCR.space) → Text → AI Mapping → Structured Data → Database
                                (OpenAI/Claude)
```

**Pros**: Extract được nhiều fields, chính xác cao  
**Cons**: Cần API key AI, tốn cost, chậm hơn

---

## 📊 Comparison Table

| Feature | OCR Config | AI Mapping Config |
|---------|-----------|-------------------|
| **Input** | Image/PDF | Text string |
| **Output** | Text | Structured JSON |
| **Cost** | FREE (Tesseract) hoặc FREE 25k/month (OCR.space) | Depends on AI provider |
| **Speed** | Fast (seconds) | Slower (5-10s with AI) |
| **Accuracy** | 70-90% | 85-95% |
| **Fields extracted** | Basic (name, email, phone) | All 20 fields |
| **Customization** | Provider settings | Field prompts, validation rules |
| **Fallback** | Switch provider | Regex → Filename → Defaults |
| **Statistics** | Usage count, success rate | Confidence score, mapping success |
| **Required for** | ✅ Mandatory (phải có để đọc file) | ⚪ Optional (improve extraction) |

---

## 🎯 Best Practice

### 1. Production Setup
```
✅ OCR Config:
   - Primary: OCR.space (FREE 25k/month, good quality)
   - Fallback: Tesseract.js (FREE unlimited, slower)
   
✅ AI Mapping Config:
   - Enable if budget allows
   - Use GPT-4o-mini or Claude Sonnet
   - Set confidence threshold: 0.7
   - Enable regex fallback
```

### 2. Development/Testing
```
✅ OCR Config:
   - Use Tesseract.js only (FREE, no API key)
   
⚪ AI Mapping Config:
   - Disable to save costs
   - Or use local models
```

### 3. Cost Optimization
```
- Small volume (<100 CVs/month): OCR.space + AI mapping
- Medium volume (100-1000): OCR.space + Conditional AI (only for complex CVs)
- Large volume (>1000): Tesseract + Regex (no AI)
```

---

## 🔧 How to Enable/Disable

### OCR Config
```sql
-- Disable OCR.space
UPDATE app_config
SET value = jsonb_set(
  value,
  '{providers,1,enabled}',
  'false'::jsonb
)
WHERE key = 'ocr_providers_list';
```

### AI Mapping Config
```sql
-- Disable AI mapping
UPDATE ai_mapping_config
SET enabled = false
WHERE config_name = 'CV Import - Auto Mapping';
```

---

## 🎓 Example Scenarios

### Scenario A: Budget-conscious startup
```
OCR: Tesseract.js (FREE)
AI Mapping: Disabled
Result: Basic extraction, saves money
```

### Scenario B: High-accuracy recruitment
```
OCR: OCR.space (FREE 25k/month)
AI Mapping: Enabled with OpenAI GPT-4
Result: 95% accuracy, best candidate profiles
```

### Scenario C: High-volume processing
```
OCR: Tesseract.js (FREE unlimited)
AI Mapping: Conditional (only if regex fails)
Result: Fast + cost-effective
```

---

## ✅ Summary

### OCR Config
- **What**: Chọn tool để extract text từ file
- **Where**: `app_config.ocr_providers_list`
- **When**: Luôn luôn (mandatory)
- **Output**: Text string

### AI Mapping Config
- **What**: Map text vào database fields bằng AI
- **Where**: `ai_mapping_config` table
- **When**: Optional (improve extraction)
- **Output**: Structured JSON

### Together
```
File → [OCR Config] → Text → [AI Mapping Config] → Data → Database
```

---

**Tác giả**: GitHub Copilot  
**Ngày**: 14/01/2025  
**Mục đích**: Làm rõ sự khác biệt giữa OCR Config và AI Mapping Config
