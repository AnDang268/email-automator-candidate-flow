# 🔄 Dynamic Field Mapping System - Hướng dẫn sử dụng

## 📋 Tổng quan

Dynamic Field Mapping System cho phép cấu hình cách AI map dữ liệu từ CV vào database **KHÔNG CẦN sửa code**, chỉ cần thay đổi config trong database.

### Trước đây (Hardcoded)
```typescript
// ImportCandidatesDialog.tsx - line 484-531
candidateData = {
  full_name: enhancedData.full_name,  // ❌ Hardcoded
  email: enhancedData.email,
  phone: enhancedData.phone,
  // ... 20+ fields hardcoded
};
```

### Bây giờ (Database-driven)
```typescript
// Chỉ cần config trong database ai_mapping_config
const mappedData = await dynamicFieldMapper.mapCVToDatabase(context);
candidateData = mappedData.candidates; // ✅ Dynamic
profileData = mappedData.candidate_profiles;
```

---

## 🏗️ Kiến trúc

### 1. Database Table: `ai_mapping_config`

**Schema:**
```sql
CREATE TABLE public.ai_mapping_config (
  id UUID PRIMARY KEY,
  config_name TEXT UNIQUE,
  enabled BOOLEAN DEFAULT false,

  -- 🔥 CORE: Field mappings (JSONB)
  field_mappings JSONB NOT NULL,

  -- AI Prompts
  system_prompt TEXT,
  extraction_prompt_template TEXT,

  -- Validation rules
  validation_rules JSONB,

  -- Statistics
  total_mappings INTEGER DEFAULT 0,
  successful_mappings INTEGER DEFAULT 0,
  avg_confidence_score DECIMAL(5,4)
);
```

### 2. Service Layer: `DynamicFieldMapper`

**Location:** `src/services/dynamicFieldMapper.ts`

**Main Methods:**
- `initialize()` - Load active config from database
- `mapCVToDatabase(context)` - Map CV data to DB fields
- `shouldTriggerMapping()` - Check if should trigger
- `updateStatistics()` - Track success/failure stats

### 3. Integration: `ImportCandidatesDialog`

**Changes:**
- Line 133-138: Initialize mapper khi dialog mở
- Line 494-583: Sử dụng mapper thay vì hardcoded mapping
- Line 529-534: Track statistics sau mỗi import

---

## 🗂️ Cấu trúc `field_mappings` JSONB

### Format
```json
{
  "candidates": {
    "field_name": {
      "priority": 1,
      "required": true,
      "validation": "email",
      "extraction_hints": ["email", "e-mail", "thư điện tử"],
      "fallback": null
    }
  },
  "candidate_profiles": {
    "field_name": { ... }
  }
}
```

### 20 Fields được map

#### Bảng `candidates` (6 fields):
1. **email** - Priority 1, Required ✅
2. **phone** - Priority 2, Required ✅
3. **full_name** - Priority 3, Required ✅
4. **date_of_birth** - Priority 4
5. **address** - Priority 5
6. **gender** - Priority 6

#### Bảng `candidate_profiles` (14 fields):
7. **current_position** - Priority 7
8. **current_company** - Priority 8
9. **years_of_experience** - Priority 9
10. **education_level** - Priority 10
11. **major** - Priority 11
12. **skills** - Priority 12
13. **certifications** - Priority 13
14. **languages** - Priority 14
15. **expected_salary** - Priority 15
16. **availability_date** - Priority 16
17. **linkedin_url** - Priority 17
18. **portfolio_url** - Priority 18
19. **work_experience_json** - Priority 19
20. **notes** - Priority 20

---

## 🎯 Validation Types

| Type | Description | Example |
|------|-------------|---------|
| `email` | Email format | `user@example.com` |
| `phone` | Phone number | `0123456789` |
| `date` | Date format | `1990-01-01` |
| `numeric` | Number with min/max | `0-50` years |
| `url` | URL format | `https://...` |
| `enum` | Allowed values | `male`, `female`, `other` |
| `array` | List of values | `["skill1", "skill2"]` |
| `json` | JSON object | `{"company": "..."}` |
| `text` | Plain text | Any text |
| `non_empty` | Must have value | Required fields |

---

## 🔧 Cách sử dụng

### 1. Xem config hiện tại

```sql
SELECT
  config_name,
  enabled,
  total_mappings,
  successful_mappings,
  avg_confidence_score
FROM ai_mapping_config
WHERE enabled = true;
```

### 2. Update field mapping

```sql
UPDATE ai_mapping_config
SET field_mappings = jsonb_set(
  field_mappings,
  '{candidates,email}',
  '{
    "priority": 1,
    "required": true,
    "validation": "email",
    "extraction_hints": ["email", "e-mail", "thư điện tử", "liên hệ email"],
    "fallback": null
  }'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

### 3. Thêm field mới

```sql
UPDATE ai_mapping_config
SET field_mappings = jsonb_set(
  field_mappings,
  '{candidates,github_url}',
  '{
    "priority": 21,
    "required": false,
    "validation": "url",
    "extraction_hints": ["github", "github profile", "git"],
    "fallback": null
  }'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

### 4. Update validation rules

```sql
UPDATE ai_mapping_config
SET validation_rules = jsonb_set(
  validation_rules,
  '{years_of_experience}',
  '{
    "min": 0,
    "max": 60
  }'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

### 5. Update AI prompts

```sql
UPDATE ai_mapping_config
SET system_prompt = 'Bạn là AI chuyên trích xuất thông tin ứng viên từ CV...',
    extraction_prompt_template = 'Từ nội dung CV sau, hãy trích xuất...'
WHERE config_name = 'default_cv_import_mapping';
```

---

## 📊 Statistics Tracking

Mỗi lần import CV, hệ thống tự động track:

```sql
SELECT
  config_name,
  total_mappings,
  successful_mappings,
  failed_mappings,
  (successful_mappings::float / NULLIF(total_mappings, 0) * 100)::numeric(5,2) as success_rate,
  avg_confidence_score,
  last_used_at
FROM ai_mapping_config
WHERE enabled = true;
```

**Ví dụ output:**
```
config_name                | total | success | failed | success_rate | avg_confidence | last_used_at
default_cv_import_mapping  | 150   | 142     | 8      | 94.67%       | 0.8834         | 2025-10-22 14:30:00
```

---

## 🔍 Extraction Logic

### Priority 1: AI Extracted Data
```typescript
if (context.extractedData.email) {
  return context.extractedData.email;
}
```

### Priority 2: Extraction Hints in Raw Text
```typescript
for (const hint of fieldConfig.extraction_hints) {
  if (cvText.includes(hint)) {
    return extractValueAfterHint(hint);
  }
}
```

### Priority 3: Filename Fallback
```typescript
// For full_name field
if (fieldName === 'full_name') {
  return extractNameFromFilename(context.fileName);
}
```

### Priority 4: Fallback Value
```typescript
if (fieldConfig.fallback !== null) {
  return fieldConfig.fallback;
}
```

---

## ⚙️ Admin UI

### 1. Xem config
**Địa chỉ:** System Admin → AI tab → AI Mapping Config Panel

**Hiển thị:**
- Config name và status (enabled/disabled)
- Số lượng mappings (total, success, failed)
- Success rate và average confidence
- Last used timestamp

### 2. Toggle enable/disable
```typescript
// Click switch trong UI
await aiMappingConfigService.toggleEnabled(configId, true/false);
```

### 3. View statistics
```typescript
const stats = await aiMappingConfigService.getStats();
console.log(stats);
```

---

## 🚀 Workflow Import CV

```mermaid
graph TD
    A[Upload CV] --> B[Extract Text/OCR]
    B --> C{Initialize DynamicFieldMapper}
    C --> D[Load Active Config from DB]
    D --> E{Check shouldTriggerMapping}
    E -->|Yes| F[Map CV to Database Fields]
    E -->|No| Z[Use Fallback Mapping]
    F --> G[Validate Each Field]
    G --> H[Apply Fallback if Invalid]
    H --> I[Create candidates + candidate_profiles]
    I --> J[Update Statistics]
    J --> K[Import Complete]
    Z --> I
```

---

## 🎓 Examples

### Example 1: Add new field "portfolio_url"

```sql
-- Step 1: Add to field_mappings
UPDATE ai_mapping_config
SET field_mappings = jsonb_set(
  field_mappings,
  '{candidate_profiles,portfolio_url}',
  '{
    "priority": 18,
    "required": false,
    "validation": "url",
    "extraction_hints": ["portfolio", "website", "personal website", "trang cá nhân"],
    "fallback": null
  }'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';

-- Step 2: Add validation rule
UPDATE ai_mapping_config
SET validation_rules = jsonb_set(
  validation_rules,
  '{portfolio_url}',
  '{
    "pattern": "^https?://.*"
  }'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

### Example 2: Change email validation

```sql
UPDATE ai_mapping_config
SET validation_rules = jsonb_set(
  validation_rules,
  '{email}',
  '{
    "pattern": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
    "required": true,
    "reject_temporary": true,
    "temp_domains": ["tempmail.com", "10minutemail.com"]
  }'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

### Example 3: Update extraction hints

```sql
UPDATE ai_mapping_config
SET field_mappings = jsonb_set(
  field_mappings,
  '{candidates,phone,extraction_hints}',
  '["phone", "telephone", "điện thoại", "số điện thoại", "mobile", "di động", "liên lạc", "hotline"]'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

---

## 🐛 Troubleshooting

### Issue 1: Mapper không initialize
**Triệu chứng:** Console log "DynamicFieldMapper initialization failed"

**Giải pháp:**
```sql
-- Check if config exists
SELECT * FROM ai_mapping_config WHERE enabled = true;

-- If not, enable default config
UPDATE ai_mapping_config
SET enabled = true
WHERE config_name = 'default_cv_import_mapping';
```

### Issue 2: Field không được map
**Triệu chứng:** Field luôn null sau import

**Debug:**
```typescript
// Check logs in browser console
// Look for: "🔄 Mapping CV data using config: ..."
// Check: mappedFields, missingFields, warnings
```

**Giải pháp:**
1. Check field name spelling
2. Add more extraction hints
3. Check validation rules (có thể quá strict)
4. Set fallback value

### Issue 3: Statistics không update
**Triệu chứng:** total_mappings không tăng

**Debug:**
```sql
-- Check function exists
SELECT proname FROM pg_proc WHERE proname = 'update_ai_mapping_stats';

-- Test manually
SELECT update_ai_mapping_stats('default_cv_import_mapping', true, 0.95, 3000);
```

---

## 📝 Best Practices

### 1. Field Naming
- Dùng snake_case: `current_company` ✅
- Tránh camelCase: `currentCompany` ❌
- Match với database column names

### 2. Priority Assignment
- 1-3: Critical fields (name, email, phone)
- 4-10: Important fields (education, experience)
- 11-20: Optional fields (portfolio, notes)

### 3. Extraction Hints
- Bao gồm cả Vietnamese và English
- Viết thường, không dấu
- 4-6 hints per field
- Cụ thể hơn = tốt hơn

### 4. Validation Rules
- Email: Strict regex
- Phone: Lenient (accept formats)
- Numbers: Set reasonable min/max
- Dates: Check age constraints

### 5. Fallback Values
- Required fields: null (force extraction)
- Optional fields: default value
- Arrays: [] (empty array)
- Booleans: false

---

## 🔐 Security Notes

### 1. Input Validation
- Tất cả fields được validate trước khi save
- Regex patterns prevent injection
- Max length constraints (100-2000 chars)

### 2. Database RLS
- Only admin can update `ai_mapping_config`
- Authenticated users can read enabled configs

### 3. API Keys
- Prompts không chứa API keys
- Keys stored separately in `app_config`

---

## 📚 Related Files

### Services
- `src/services/dynamicFieldMapper.ts` - Main mapper logic
- `src/services/aiMappingConfigService.ts` - CRUD operations
- `src/services/pdfImportFix.ts` - PDF validation & extraction

### Components
- `src/components/ImportCandidatesDialog.tsx` - Uses mapper
- `src/components/AIMappingConfigPanel.tsx` - Admin UI

### Types
- `src/types/aiMappingConfig.ts` - TypeScript interfaces

### Database
- `supabase/migrations/20251014010000_create_ai_mapping_config.sql` - Schema

---

## 📖 Changelog

### Version 1.0 (2025-10-22)
- ✅ Initial implementation
- ✅ Support 20 fields (6 candidates + 14 profiles)
- ✅ Statistics tracking
- ✅ Validation rules
- ✅ Fallback strategies
- ✅ Multi-provider AI support

### Future Enhancements
- [ ] UI for editing field_mappings (JSON editor)
- [ ] Export/Import mapping configs
- [ ] A/B testing different configs
- [ ] Machine learning to optimize extraction hints
- [ ] Auto-suggest new fields based on CV patterns

---

## 🎯 Kết luận

Dynamic Field Mapping System giúp:
- ✅ **Dễ maintain:** Không cần sửa code khi thêm/sửa fields
- ✅ **Flexible:** Config theo nhu cầu khác nhau
- ✅ **Trackable:** Statistics chi tiết cho optimization
- ✅ **Scalable:** Dễ dàng thêm fields mới
- ✅ **Reliable:** Fallback strategies đảm bảo luôn có data

**Next steps:**
1. Test với 10-20 CV samples
2. Tune extraction hints dựa trên results
3. Adjust validation rules nếu cần
4. Monitor statistics để improve
