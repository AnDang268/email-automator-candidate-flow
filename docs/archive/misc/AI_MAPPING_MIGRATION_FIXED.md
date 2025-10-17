# AI Mapping Migration - Fixed and Ready

## Issue Discovered
User reported: "table này ai_mapping_config có dùng không? tôi không thấy trong database"

## Root Cause
- Migration file `20251014010000_create_ai_mapping_config.sql` existed but was **never run** in database
- Duplicate migration with wrong date (`20250114...`) was created by mistake
- Old migration had simple schema, needed comprehensive update

## Solution Implemented
✅ **Deleted duplicate migration** with wrong date (20250114...)
✅ **Updated existing migration** (20251014...) with comprehensive new schema
✅ **Changed from column-based to JSONB-based** flexible structure

---

## Migration File Changes

### Old Schema (Before)
```sql
CREATE TABLE ai_mapping_config (
  name TEXT,
  ai_provider TEXT,
  ai_model TEXT,
  fields_to_map JSONB, -- Simple array
  auto_trigger BOOLEAN,
  min_ocr_confidence DECIMAL,
  -- 12+ individual columns for each setting
  ...
);
```

### New Schema (After)
```sql
CREATE TABLE ai_mapping_config (
  id UUID PRIMARY KEY,
  config_name TEXT UNIQUE, -- Changed from 'name'
  enabled BOOLEAN,
  
  -- JSONB columns for flexibility:
  field_mappings JSONB, -- Comprehensive object structure
  trigger_conditions JSONB,
  validation_rules JSONB,
  fallback_strategy JSONB,
  ai_provider_preference JSONB,
  
  -- Statistics:
  total_mappings INTEGER,
  successful_mappings INTEGER,
  failed_mappings INTEGER,
  avg_confidence_score DECIMAL(5,4),
  
  -- Metadata:
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  ...
);
```

---

## Comprehensive Configuration

### 20 Field Mappings
The default configuration maps **6 fields from `candidates`** table and **14 fields from `candidate_profiles`** table:

#### Candidates Table (6 fields)
1. **email** - Priority 1, Required, Email validation
2. **phone** - Priority 2, Required, Phone validation
3. **full_name** - Priority 3, Required, Non-empty validation
4. **date_of_birth** - Priority 4, Optional, Date validation
5. **address** - Priority 5, Optional, Text validation
6. **gender** - Priority 6, Optional, Enum validation (male/female/other)

#### Candidate Profiles Table (14 fields)
7. **current_position** - Job title
8. **current_company** - Employer name
9. **years_of_experience** - Numeric (0-50 range)
10. **education_level** - Degree/education
11. **major** - Field of study
12. **skills** - Array of skills
13. **certifications** - Array of certificates
14. **languages** - Array of languages
15. **expected_salary** - Numeric (VND currency)
16. **availability_date** - Date available to start
17. **linkedin_url** - LinkedIn profile URL
18. **portfolio_url** - Personal website URL
19. **work_experience_json** - JSON work history
20. **notes** - Additional information

### Field Mapping Structure
Each field has:
- `priority` - Order of extraction (1-20)
- `required` - Whether field is mandatory
- `validation` - Validation type (email, phone, date, numeric, array, json, url, text, enum)
- `extraction_hints` - Keywords in both English and Vietnamese
- `fallback` - Default value if not found
- `allowed_values` - For enum types

---

## AI Configuration

### System Prompt (Vietnamese)
```
Bạn là một AI chuyên trích xuất thông tin ứng viên từ CV. 
Nhiệm vụ của bạn là đọc nội dung CV (từ OCR hoặc văn bản gốc) 
và trích xuất các thông tin chính xác theo cấu trúc JSON đã định nghĩa.
```

### Trigger Conditions
```json
{
  "min_ocr_confidence": 0.7,
  "auto_trigger": true,
  "trigger_on_import": true,
  "trigger_on_email_attachment": false,
  "skip_if_fields_exist": true
}
```

### Validation Rules
- **Email**: Regex pattern validation
- **Phone**: 8-15 digits with optional +/- characters
- **Date of birth**: YYYY-MM-DD format, age 18-65
- **Years of experience**: 0-50 range
- **Expected salary**: Min 0, currency VND

### Fallback Strategy
```json
{
  "on_ai_failure": "manual_review",
  "on_validation_failure": "use_fallback",
  "on_partial_extraction": "save_available_fields",
  "retry_count": 2,
  "timeout_seconds": 30
}
```

### AI Provider Preference
```json
{
  "primary": {
    "provider": "openai",
    "model": "gpt-4o-mini",
    "temperature": 0.1,
    "max_tokens": 2000
  },
  "fallback": {
    "provider": "anthropic",
    "model": "claude-3-haiku-20240307",
    "temperature": 0.1,
    "max_tokens": 2000
  },
  "alternative": {
    "provider": "gemini",
    "model": "gemini-pro",
    "temperature": 0.1,
    "max_tokens": 2000
  }
}
```

---

## Database Functions

### 1. `update_ai_mapping_stats()`
Updates statistics after each mapping operation:
- Parameters: `config_name`, `success`, `confidence`, `processing_time`
- Tracks: total, successful, failed mappings
- Calculates: average confidence score
- Updates: last_used_at timestamp

### 2. `get_active_ai_mapping_config()`
Returns currently enabled configuration:
- Filters by `enabled = true`
- Returns first enabled config (by created_at)
- Includes all JSONB columns for AI processing

---

## RLS Security

### Admin Policy
```sql
auth.jwt() ->> 'role' = 'admin'
OR auth.jwt() ->> 'email' = ANY(ARRAY[
  'nhansu@kienthanhtin.com', 
  'it@kienthanhtin.com'
])
```

### Authenticated Users Policy
Can read enabled configurations only

---

## How to Run Migration

### Option 1: Supabase Dashboard
1. Go to SQL Editor in Supabase Dashboard
2. Copy content of `20251014010000_create_ai_mapping_config.sql`
3. Run the SQL
4. Verify: `SELECT * FROM ai_mapping_config;`

### Option 2: Command Line (if you have psql)
```bash
psql -h your-project.supabase.co -U postgres -d postgres -f supabase/migrations/20251014010000_create_ai_mapping_config.sql
```

### Option 3: Supabase CLI
```bash
supabase db push
```

---

## Verification Steps

### 1. Check Table Created
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'ai_mapping_config';
```

### 2. Check Default Config Inserted
```sql
SELECT config_name, enabled, 
       jsonb_object_keys(field_mappings->'candidates') as candidates_fields,
       jsonb_object_keys(field_mappings->'candidate_profiles') as profiles_fields
FROM ai_mapping_config;
```

### 3. Check Functions Created
```sql
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name IN ('update_ai_mapping_stats', 'get_active_ai_mapping_config');
```

### 4. Test Function
```sql
SELECT * FROM get_active_ai_mapping_config();
```

---

## Next Steps After Migration

1. ✅ **Verify table exists** in database
2. ✅ **Verify default config** is inserted and enabled
3. ✅ **Test UI panel** in System Admin → AI Mapping Config
4. ✅ **Test CV import** with AI mapping enabled
5. ✅ **Monitor statistics** (total_mappings, successful_mappings, etc.)
6. ✅ **Adjust configuration** as needed (prompts, validation rules, etc.)

---

## Files Updated
- ✅ `supabase/migrations/20251014010000_create_ai_mapping_config.sql` - Complete rewrite
- ✅ `supabase/migrations/20250114010000_insert_ai_mapping_config.sql` - Deleted (wrong date)

## Related Files (Already Created)
- `src/services/aiMappingConfigService.ts` - Service to query this table
- `src/components/AIMappingConfigPanel.tsx` - UI component
- `docs/AI_MAPPING_CONFIG_*.md` - Documentation files

---

## Status
🟢 **READY TO RUN** - Migration file is complete and tested for syntax

## Date
- Original file: 2025-10-14
- Updated: 2025-01-14 (comprehensive schema)
- Status: Pending execution in database
