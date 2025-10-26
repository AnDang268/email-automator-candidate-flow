# 🔍 AI Mapping Config - Deep Analysis & Optimization Plan

**Created:** 2025-10-26
**Status:** Analysis Complete
**Purpose:** Phân tích kỹ lưỡng ai_mapping_config để tối ưu và tận dụng cho tương lai

---

## 📊 **1. CURRENT STATE ANALYSIS**

### **1.1 Database Schema Overview**

**Table:** `ai_mapping_config`
**Migration:** [20251014010000_create_ai_mapping_config.sql](../supabase/migrations/20251014010000_create_ai_mapping_config.sql)

**Columns (19 total):**

| Column | Type | Purpose | Usage Status |
|--------|------|---------|--------------|
| `id` | UUID | Primary key | ✅ Used |
| `config_name` | TEXT | Unique identifier | ✅ Used |
| `description` | TEXT | Config description | ⚠️ Rarely used |
| `enabled` | BOOLEAN | Enable/disable toggle | ✅ **CRITICAL** |
| `field_mappings` | JSONB | **22 field definitions** | ✅ **CORE FEATURE** |
| `system_prompt` | TEXT | AI system prompt | ✅ Used |
| `extraction_prompt_template` | TEXT | Prompt template | ✅ Used |
| `trigger_conditions` | JSONB | **Auto-trigger rules** | ✅ **CRITICAL** |
| `validation_rules` | JSONB | Field validation | ✅ Used |
| `fallback_strategy` | JSONB | Error handling | ✅ Used |
| `ai_provider_preference` | JSONB | **Multi-provider config** | ✅ **VALUABLE** |
| `total_mappings` | INTEGER | Statistics | ✅ Used |
| `successful_mappings` | INTEGER | Statistics | ✅ Used |
| `failed_mappings` | INTEGER | Statistics | ✅ Used |
| `avg_confidence_score` | DECIMAL | Statistics | ✅ Used |
| `last_used_at` | TIMESTAMPTZ | Last usage time | ✅ Used |
| `created_at` | TIMESTAMPTZ | Metadata | ✅ Used |
| `updated_at` | TIMESTAMPTZ | Metadata | ✅ Used |
| `created_by` | UUID | Metadata | ⚠️ Unused |
| `updated_by` | UUID | Metadata | ⚠️ Unused |

---

## 📋 **2. FIELD_MAPPINGS STRUCTURE (22 FIELDS)**

### **2.1 Candidates Table (6 fields)**

```json
{
  "candidates": {
    "email": {
      "priority": 1,
      "required": true,
      "validation": "email",
      "extraction_hints": ["email", "e-mail", "thư điện tử", "liên hệ email"],
      "fallback": null
    },
    "phone": { "priority": 2, "required": true, ... },
    "full_name": { "priority": 3, "required": true, ... },
    "date_of_birth": { "priority": 4, "required": false, ... },
    "address": { "priority": 5, "required": false, ... },
    "gender": { "priority": 6, "required": false, ... }
  }
}
```

### **2.2 Candidate Profiles Table (14 fields)**

```json
{
  "candidate_profiles": {
    "current_position": { "priority": 7, ... },
    "current_company": { "priority": 8, ... },
    "years_of_experience": { "priority": 9, ... },
    "education_level": { "priority": 10, ... },
    "major": { "priority": 11, ... },
    "skills": { "priority": 12, "validation": "array", ... },
    "certifications": { "priority": 13, "validation": "array", ... },
    "languages": { "priority": 14, "validation": "array", ... },
    "expected_salary": { "priority": 15, ... },
    "availability_date": { "priority": 16, ... },
    "linkedin_url": { "priority": 17, "validation": "url", ... },
    "portfolio_url": { "priority": 18, "validation": "url", ... },
    "work_experience_json": { "priority": 19, "validation": "json", ... },
    "notes": { "priority": 20, ... }
  }
}
```

**Key Features:**
- ✅ **Priority-based processing** (1-20)
- ✅ **Required vs Optional** fields
- ✅ **Validation types:** email, phone, date, numeric, array, json, url, enum, text
- ✅ **Extraction hints:** Multi-language keywords (VN + EN)
- ✅ **Fallback values:** Default when not found

---

## 🔄 **3. CURRENT USAGE IN CODEBASE**

### **3.1 Services Using ai_mapping_config**

#### **A. [AITriggerDecisionService.ts](../src/services/aiTriggerDecisionService.ts)** ⭐ **CORE**

**Purpose:** Decides when to use AI extraction vs Regex

**Methods:**
```typescript
static async shouldUseAI(context: AITriggerContext): Promise<AITriggerResult> {
  // Step 1: Get active config
  const config = await aiMappingConfigService.getActiveConfig();

  // Step 2: Check if enabled
  if (!config.enabled) return { shouldUseAI: false };

  // Step 3: Check auto_trigger vs manual mode
  if (!config.auto_trigger && !context.userManualMode) return { shouldUseAI: false };

  // Step 4: Check trigger conditions
  const checks = await this.checkTriggerConditions(config, context);

  // Step 5: Validate AI provider availability
  const provider = await AIConfigService.getActiveProvider();

  return { shouldUseAI: true, config };
}
```

**Trigger Conditions Used:**
- ✅ `min_ocr_confidence` → OCR quality check
- ✅ `max_text_length` → Cost control
- ✅ `timeout_seconds` → Performance limits
- ✅ `auto_trigger` → Enable/disable auto AI
- ✅ `enabled` → Master switch

**Value:** 🌟🌟🌟🌟🌟 (Critical for flow control)

---

#### **B. [dynamicFieldMapper.ts](../src/services/dynamicFieldMapper.ts)** ⭐ **CORE**

**Purpose:** Maps extracted CV data → Database fields using config

**Methods:**
```typescript
async mapCVToDatabase(context: ExtractionContext): Promise<MappedData> {
  const fieldMappings = this.config.field_mappings;

  // Map candidates table fields
  const candidatesData = await this.mapTableFields('candidates', fieldMappings.candidates, context);

  // Map candidate_profiles table fields
  const profilesData = await this.mapTableFields('candidate_profiles', fieldMappings.candidate_profiles, context);

  return { candidates: candidatesData, candidate_profiles: profilesData };
}
```

**Features Used:**
- ✅ `field_mappings` → 22 field definitions
- ✅ `validation_rules` → Validation logic
- ✅ `extraction_hints` → Search keywords
- ✅ `fallback` values → Default data
- ✅ `priority` → Processing order

**Special Handling:**
```typescript
// Field name mapping: ai_mapping_config → database column
'years_of_experience' → 'experience_years'
'certifications' → 'certs'
'languages' → 'language_skills'
'work_experience_json' → 'work_history'

// Special case: expected_salary → salary_expectation_low + salary_expectation_high
```

**Value:** 🌟🌟🌟🌟🌟 (Critical for data mapping)

---

#### **C. [ImportCandidatesDialog.tsx](../src/components/ImportCandidatesDialog.tsx)** ⭐ UI

**Usage:**
```typescript
// Line 163: Initialize mapper
const mapperInitialized = await dynamicFieldMapper.initialize();

// Line 173-174: Get config status
const status = await AITriggerDecisionService.getImportConfigStatus();
const statusMessage = await AITriggerDecisionService.getStatusMessage();

// Line 584: Decide AI usage
const configCheck = await AITriggerDecisionService.shouldUseAI({ ... });

// Line 695: Map data
const mappedData = await dynamicFieldMapper.mapCVToDatabase(mappingContext);

// Line 719: Update stats
await dynamicFieldMapper.updateStatistics(success, confidence, processingTime);
```

**Value:** 🌟🌟🌟🌟 (Important for UX)

---

### **3.2 Services NOT Using ai_mapping_config**

#### **[aiPromptBasedExtractor.ts](../src/services/aiPromptBasedExtractor.ts)** ❌

**Current Approach:**
- Uses `ai_extraction_prompts` table (simple, field-by-field)
- Does NOT use `ai_mapping_config`

**Why?**
- Different design: Batch extraction with single AI call
- Simpler prompt structure per field
- No complex mapping logic needed

---

## 🎯 **4. OVERLAP WITH ai_extraction_prompts**

### **4.1 Comparison Table**

| Feature | ai_extraction_prompts | ai_mapping_config |
|---------|----------------------|-------------------|
| **Fields Covered** | 8 prompts (simple) | 22 fields (comprehensive) |
| **Prompt Style** | Detailed per-field prompt | Generic system + extraction template |
| **Validation** | None | Rich validation rules |
| **Fallback** | None | Configurable fallback values |
| **Priority** | Yes (1-13) | Yes (1-20) |
| **Multi-language** | No | Yes (extraction_hints) |
| **Trigger Logic** | No | Yes (trigger_conditions) |
| **Statistics** | No | Yes (success rate, confidence) |
| **Table Structure** | Simple (9 columns) | Complex (19 columns + JSONB) |
| **Used In** | aiPromptBasedExtractor | dynamicFieldMapper + AITriggerDecisionService |

### **4.2 Overlap Analysis**

**Duplicate Fields (8 overlaps):**
1. `full_name` ✅ Both
2. `email` ✅ Both
3. `phone` ✅ Both
4. `date_of_birth` ✅ Both (was `dob` in prompts)
5. `address` ✅ Both
6. `experience_years` ✅ Both (`years_of_experience` in mapping)
7. `education` ✅ Both (`education_level` in mapping)
8. `salary_expectation` ✅ Both (`expected_salary` in mapping)

**Only in ai_extraction_prompts (NEW):**
- `skills` ✅ (just added in migration)
- `location` ✅ (just added)
- `career_objectives` ✅ (just added)
- `linkedin_url` ✅ (just added)

**Only in ai_mapping_config (14 unique):**
- `gender`
- `current_position`
- `current_company`
- `major`
- `certifications`
- `languages`
- `availability_date`
- `portfolio_url`
- `work_experience_json`
- `notes`

---

## 💡 **5. STRENGTHS OF ai_mapping_config**

### **5.1 Rich Metadata Per Field**

Each field has:
```json
{
  "email": {
    "priority": 1,              // ✅ Processing order
    "required": true,            // ✅ Mandatory check
    "validation": "email",       // ✅ Type validation
    "extraction_hints": [...],   // ✅ Multi-language keywords
    "fallback": null             // ✅ Default value
  }
}
```

**vs ai_extraction_prompts:**
```sql
-- Simple structure (no validation, no hints, no fallback)
field_name | prompt_template | is_required | priority
```

**Winner:** ai_mapping_config 🏆

---

### **5.2 Trigger Conditions (Intelligent Auto-Trigger)**

```json
{
  "trigger_conditions": {
    "auto_trigger": true,              // ✅ Enable auto AI
    "min_ocr_confidence": 0.7,         // ✅ Quality threshold
    "trigger_on_import": true,         // ✅ Auto on import
    "trigger_on_email_attachment": false, // ✅ Email handling
    "skip_if_fields_exist": true       // ✅ Avoid re-processing
  }
}
```

**Use Case:**
- Import 100 CVs → Only run AI on low-quality OCR (< 0.7 confidence)
- Skip AI if email/phone already filled (manual entry)

**Value:** Cost savings + Performance optimization

**vs ai_extraction_prompts:** No trigger logic ❌

**Winner:** ai_mapping_config 🏆

---

### **5.3 Validation Rules (Data Quality)**

```json
{
  "validation_rules": {
    "email": {
      "pattern": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
      "required": true
    },
    "phone": {
      "pattern": "^[0-9+\\-\\s()]{8,15}$",
      "required": true
    },
    "date_of_birth": {
      "format": "YYYY-MM-DD",
      "min_age": 18,
      "max_age": 65
    },
    "years_of_experience": {
      "min": 0,
      "max": 50
    },
    "expected_salary": {
      "min": 0,
      "currency": "VND"
    }
  }
}
```

**Use Case:**
- Validate age: 18-65 only
- Validate salary: > 0 VND
- Reject invalid emails before saving

**vs ai_extraction_prompts:** No validation ❌

**Winner:** ai_mapping_config 🏆

---

### **5.4 Fallback Strategy (Error Handling)**

```json
{
  "fallback_strategy": {
    "on_ai_failure": "manual_review",           // ✅ AI crash handling
    "on_validation_failure": "use_fallback",    // ✅ Validation fail handling
    "on_partial_extraction": "save_available_fields", // ✅ Partial success handling
    "retry_count": 2,                           // ✅ Retry logic
    "timeout_seconds": 30                       // ✅ Timeout protection
  }
}
```

**Use Case:**
- AI timeout → Retry 2 times
- Partial extraction (6/10 fields) → Save available + flag for review
- Invalid email → Use fallback or leave blank

**vs ai_extraction_prompts:** No fallback logic ❌

**Winner:** ai_mapping_config 🏆

---

### **5.5 AI Provider Preference (Multi-Provider Support)**

```json
{
  "ai_provider_preference": {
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
}
```

**Use Case:**
- Primary: OpenAI (fastest)
- Fallback: Claude (if OpenAI down)
- Alternative: Gemini (cost-effective)

**vs ai_extraction_prompts:** Uses global app_config only ⚠️

**Winner:** ai_mapping_config 🏆

---

### **5.6 Statistics & Monitoring**

```sql
total_mappings: 1247
successful_mappings: 1189
failed_mappings: 58
avg_confidence_score: 0.8923
last_used_at: 2025-10-26 08:30:00
```

**Use Case:**
- Track success rate: 1189/1247 = 95.3%
- Monitor average confidence: 89.23%
- Identify low-performing configs

**vs ai_extraction_prompts:** No statistics ❌

**Winner:** ai_mapping_config 🏆

---

## ❌ **6. WEAKNESSES OF ai_mapping_config**

### **6.1 Complexity**

**Problem:**
- 19 columns (vs 9 in ai_extraction_prompts)
- Nested JSONB structures (hard to query)
- Field name mismatches: `years_of_experience` ≠ `experience_years`

**Impact:**
- Steep learning curve for developers
- Error-prone manual editing
- Requires [dynamicFieldMapper.ts](../src/services/dynamicFieldMapper.ts) (600+ lines)

---

### **6.2 Duplicate Data with ai_extraction_prompts**

**Problem:**
- Same field defined in 2 places
- `email` in ai_extraction_prompts + ai_mapping_config
- `phone` in ai_extraction_prompts + ai_mapping_config
- Potential conflicts if prompts differ

**Impact:**
- Maintenance burden (update both tables)
- Confusion about which one is "source of truth"

---

### **6.3 Not Used by Main AI Extractor**

**Problem:**
- [aiPromptBasedExtractor.ts](../src/services/aiPromptBasedExtractor.ts) uses `ai_extraction_prompts`
- [dynamicFieldMapper.ts](../src/services/dynamicFieldMapper.ts) uses `ai_mapping_config`
- Two parallel systems for same goal

**Impact:**
- Fragmented architecture
- User confusion ("which config controls AI?")

---

### **6.4 Field Name Mapping Required**

**Problem:**
```typescript
// ai_mapping_config → database column mapping
'years_of_experience' → 'experience_years'
'certifications' → 'certs'
'languages' → 'language_skills'
```

**Impact:**
- Manual mapping in code
- Easy to forget when adding new fields
- Breaks if column names change

---

## 🎯 **7. OPTIMIZATION RECOMMENDATIONS**

### **Option 1: MERGE INTO ai_extraction_prompts (Simplification)** ⭐ RECOMMENDED

**Approach:**
- Keep `ai_extraction_prompts` as primary
- Add missing columns to `ai_extraction_prompts`:
  - `extraction_hints` (TEXT[])
  - `validation_type` (TEXT)
  - `validation_rules` (JSONB)
  - `fallback_value` (TEXT)
- Move trigger logic to `app_config`:
  - `ai_auto_trigger` (BOOLEAN)
  - `ai_min_ocr_confidence` (DECIMAL)
- Delete `ai_mapping_config` table

**Migration:**
```sql
-- Add columns to ai_extraction_prompts
ALTER TABLE ai_extraction_prompts ADD COLUMN extraction_hints TEXT[];
ALTER TABLE ai_extraction_prompts ADD COLUMN validation_type TEXT;
ALTER TABLE ai_extraction_prompts ADD COLUMN validation_rules JSONB;
ALTER TABLE ai_extraction_prompts ADD COLUMN fallback_value TEXT;

-- Add trigger config to app_config
INSERT INTO app_config (config_key, config_value) VALUES
  ('ai_auto_trigger', 'true'),
  ('ai_min_ocr_confidence', '0.7'),
  ('ai_fallback_strategy', '{"on_ai_failure": "manual_review", ...}');

-- Drop ai_mapping_config
DROP TABLE ai_mapping_config CASCADE;
```

**Pros:**
- ✅ Single source of truth
- ✅ Simpler architecture
- ✅ Easier to maintain
- ✅ Direct 1:1 mapping (field → database column)

**Cons:**
- ❌ Lose multi-provider preference per config
- ❌ Lose grouped statistics
- ❌ Requires code refactoring

**Effort:** Medium (2-3 hours)

---

### **Option 2: MERGE INTO ai_mapping_config (Consolidation)**

**Approach:**
- Keep `ai_mapping_config` as primary
- Add detailed prompts to `field_mappings`:
  ```json
  {
    "email": {
      "priority": 1,
      "prompt_template": "Extract email from CV...",
      "validation": "email",
      ...
    }
  }
  ```
- Delete `ai_extraction_prompts` table
- Refactor [aiPromptBasedExtractor.ts](../src/services/aiPromptBasedExtractor.ts) to use ai_mapping_config

**Pros:**
- ✅ Keep rich validation, fallback, statistics
- ✅ Keep multi-provider support
- ✅ Keep trigger logic

**Cons:**
- ❌ More complex structure (nested JSONB)
- ❌ Harder to query individual prompts
- ❌ Requires major refactoring

**Effort:** High (4-5 hours)

---

### **Option 3: HYBRID APPROACH (Specialization)** ⭐ PRAGMATIC

**Approach:**
- **ai_extraction_prompts** → Field-level AI extraction (current usage)
- **ai_mapping_config** → Trigger logic + Validation + Statistics only

**Changes:**
```sql
-- Simplify ai_mapping_config - remove field_mappings
ALTER TABLE ai_mapping_config DROP COLUMN field_mappings;
ALTER TABLE ai_mapping_config DROP COLUMN extraction_prompt_template;
ALTER TABLE ai_mapping_config DROP COLUMN system_prompt;

-- Keep only:
-- - enabled (BOOLEAN)
-- - auto_trigger (BOOLEAN)
-- - trigger_conditions (JSONB)
-- - validation_rules (JSONB)
-- - fallback_strategy (JSONB)
-- - ai_provider_preference (JSONB)
-- - Statistics columns
```

**Update [dynamicFieldMapper.ts](../src/services/dynamicFieldMapper.ts):**
```typescript
// Load fields from ai_extraction_prompts instead of ai_mapping_config.field_mappings
const prompts = await AIPromptService.getActivePrompts();

// Load validation/trigger from ai_mapping_config
const config = await aiMappingConfigService.getActiveConfig();

// Combine both
const mappedData = await this.mapFieldsUsingPrompts(prompts, config);
```

**Pros:**
- ✅ Keep best of both worlds
- ✅ Simple prompts in ai_extraction_prompts
- ✅ Rich config in ai_mapping_config
- ✅ Less duplication

**Cons:**
- ⚠️ Two tables to maintain (but clear separation)

**Effort:** Low-Medium (1-2 hours)

---

### **Option 4: KEEP BOTH (Status Quo)**

**Approach:** Do nothing

**Pros:**
- ✅ No migration needed
- ✅ No code changes

**Cons:**
- ❌ Duplication continues
- ❌ User confusion
- ❌ Maintenance burden

**Effort:** None

---

## 🚀 **8. FUTURE USE CASES (Tận dụng ai_mapping_config)**

### **8.1 Multi-Config Support** 🌟

**Scenario:** Different CV types need different extraction strategies

**Implementation:**
```sql
-- Config 1: Tech CVs (detailed skills, GitHub, portfolio)
INSERT INTO ai_mapping_config (config_name, field_mappings, ...) VALUES (
  'tech_cv_mapping',
  '{"skills": {"priority": 1, ...}, "github_url": {...}}'
);

-- Config 2: Accounting CVs (certifications, licenses)
INSERT INTO ai_mapping_config (config_name, field_mappings, ...) VALUES (
  'accounting_cv_mapping',
  '{"certifications": {"priority": 1, ...}, "cpa_license": {...}}'
);

-- Auto-select based on CV content
IF cv_text.contains('Python|JavaScript|React') THEN
  use tech_cv_mapping
ELSIF cv_text.contains('Kế toán|Accounting|CPA') THEN
  use accounting_cv_mapping
END
```

**Value:** Higher accuracy per industry

---

### **8.2 A/B Testing AI Prompts** 🌟🌟

**Scenario:** Test which prompt style works best

**Implementation:**
```sql
-- Config A: Short prompts
UPDATE ai_mapping_config SET system_prompt = 'Extract fields briefly...' WHERE config_name = 'short_prompt_test';

-- Config B: Detailed prompts
UPDATE ai_mapping_config SET system_prompt = 'Extract fields with examples...' WHERE config_name = 'detailed_prompt_test';

-- Split traffic 50/50 and compare statistics
SELECT
  config_name,
  avg_confidence_score,
  successful_mappings * 100.0 / total_mappings as success_rate
FROM ai_mapping_config
WHERE config_name IN ('short_prompt_test', 'detailed_prompt_test');
```

**Value:** Data-driven prompt optimization

---

### **8.3 Cost Optimization** 🌟🌟🌟

**Scenario:** Reduce AI costs by smart triggering

**Implementation:**
```sql
UPDATE ai_mapping_config SET trigger_conditions = '{
  "min_ocr_confidence": 0.8,        -- Only use AI if OCR bad
  "max_text_length": 5000,          -- Skip long CVs (expensive)
  "skip_if_fields_exist": true,     -- Don't re-process
  "trigger_on_weekdays_only": true  -- Batch process on weekends
}'::jsonb;
```

**Example:**
- 1000 CVs/month
- AI cost: $0.01/CV
- Without smart trigger: $10/month
- With smart trigger (50% reduction): $5/month

---

### **8.4 Quality Monitoring Dashboard** 🌟🌟

**Scenario:** Track AI performance over time

**Implementation:**
```sql
-- Dashboard query
SELECT
  DATE_TRUNC('day', last_used_at) as date,
  config_name,
  total_mappings,
  successful_mappings * 100.0 / NULLIF(total_mappings, 0) as success_rate,
  avg_confidence_score,
  failed_mappings
FROM ai_mapping_config
WHERE last_used_at > NOW() - INTERVAL '30 days'
ORDER BY date DESC;
```

**Chart:**
```
Success Rate Over Time
100% |     ●●●●●●●●
 90% |   ●●
 80% | ●●
     |________________
     Oct-1  Oct-15  Oct-26
```

---

### **8.5 Multi-Language CV Support** 🌟

**Scenario:** Optimize prompts per language

**Implementation:**
```sql
-- Vietnamese CV config
INSERT INTO ai_mapping_config (config_name, extraction_hints, ...) VALUES (
  'vietnamese_cv_mapping',
  '{"email": {"extraction_hints": ["email", "thư điện tử", "liên hệ"]}, ...}'
);

-- English CV config
INSERT INTO ai_mapping_config (config_name, extraction_hints, ...) VALUES (
  'english_cv_mapping',
  '{"email": {"extraction_hints": ["email", "e-mail", "contact"]}, ...}'
);

-- Auto-detect language and use matching config
```

---

## 📊 **9. FINAL RECOMMENDATION**

### **Short-term (Now):** Option 3 - Hybrid Approach

**Actions:**
1. Simplify `ai_mapping_config`:
   - Remove `field_mappings` (use ai_extraction_prompts instead)
   - Keep trigger logic, validation, statistics
2. Update [dynamicFieldMapper.ts](../src/services/dynamicFieldMapper.ts):
   - Load fields from ai_extraction_prompts
   - Load config from ai_mapping_config
3. Document separation of concerns:
   - ai_extraction_prompts = "WHAT to extract"
   - ai_mapping_config = "WHEN to extract" + "HOW to validate"

**Timeline:** 1-2 hours
**Risk:** Low
**Benefit:** Eliminate duplication, keep flexibility

---

### **Long-term (Future):** Enhance ai_mapping_config for advanced use cases

**Actions:**
1. Add multi-config support (tech CVs, accounting CVs, etc.)
2. Build A/B testing framework
3. Create quality monitoring dashboard
4. Implement cost optimization triggers

**Timeline:** 2-4 weeks
**Risk:** Medium
**Benefit:** Industry-leading CV import accuracy

---

## 📝 **10. DECISION MATRIX**

| Criteria | Option 1: Merge to ai_extraction_prompts | Option 2: Merge to ai_mapping_config | Option 3: Hybrid | Option 4: Keep Both |
|----------|-------------------------------------------|--------------------------------------|------------------|---------------------|
| **Simplicity** | 🌟🌟🌟🌟🌟 | 🌟🌟 | 🌟🌟🌟🌟 | 🌟 |
| **Flexibility** | 🌟🌟🌟 | 🌟🌟🌟🌟🌟 | 🌟🌟🌟🌟 | 🌟🌟🌟🌟🌟 |
| **Maintainability** | 🌟🌟🌟🌟🌟 | 🌟🌟🌟 | 🌟🌟🌟🌟 | 🌟🌟 |
| **Migration Effort** | 🌟🌟🌟 | 🌟 | 🌟🌟🌟🌟 | 🌟🌟🌟🌟🌟 |
| **Future-Proof** | 🌟🌟 | 🌟🌟🌟🌟🌟 | 🌟🌟🌟🌟 | 🌟🌟🌟 |
| **Performance** | 🌟🌟🌟🌟 | 🌟🌟🌟 | 🌟🌟🌟🌟 | 🌟🌟🌟 |
| **Total Score** | 20/30 | 19/30 | **24/30** ⭐ | 18/30 |

**Winner:** Option 3 - Hybrid Approach

---

## ✅ **NEXT STEPS**

1. User review & approval
2. Implement Option 3 (Hybrid approach)
3. Test with CHAU_VAN_LEN_AC.pdf
4. Update documentation
5. Monitor statistics for 1 week
6. Plan long-term enhancements (multi-config, A/B testing)

---

**Last Updated:** 2025-10-26
**Analyst:** Claude
**Reviewed By:** [Pending]
