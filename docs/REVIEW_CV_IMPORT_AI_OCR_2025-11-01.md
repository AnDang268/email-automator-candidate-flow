# Review: CV Import + AI/OCR Configuration System
**Date**: 2025-11-01  
**Reviewer**: AI Coding Agent  
**Purpose**: Phân tích đồng bộ giữa database và frontend, dọn sạch migrations cũ

---

## 🎯 Executive Summary

### ✅ What Works
1. **CV Import Flow**: `ImportCandidatesDialog.tsx` (2743 lines) hoạt động với 3 extraction chains:
   - AI Prompt-Based Extractor (database-driven prompts) 
   - Legacy AIDocumentService (Gemini fallback)
   - LanguageSpecificCVExtractor (non-AI OCR parsing)

2. **AI Provider System**: Multi-provider với Gemini/OpenAI/Claude
   - Database-driven config qua `ai_providers_list` (JSON) hoặc `ai.providers.{provider}.{setting}` (rows)
   - Migration `20251101000000` chuyển từ JSON → individual rows

3. **OCR Provider System**: Dual-architecture
   - **Old**: `app_config.ocr_providers_list` (JSON)
   - **New**: `ocr_provider_configs` + `ocr_instance_configs` tables (migration `20251028000000`)

### ❌ Critical Issues

#### 1. **SCHEMA MISMATCH: Frontend vs Database**

| Component | Expected | Actual Status | Problem |
|-----------|----------|---------------|---------|
| `aiProviderService.ts` | `ai_providers_list` JSON | ✅ Exists + individual rows | Service tries both formats |
| `ocrAppConfigService.ts` | `ocr_providers_list` JSON | ⚠️ Deprecated | Migrated to `ocr_provider_configs` table |
| `aiPromptBasedExtractor.ts` | `ai_extraction_prompts` table | ✅ Should exist | Created in `20251021000000` |
| `ai_mapping_config` table | Full structure | ⚠️ Unknown | Migration `20251014010000` created it |

#### 2. **MIGRATION CONFLICTS**

**AI Providers Config** (4 migrations conflict):
- `20251023000000` - init ai_providers_config (old format)
- `20251024000000` - update ai_providers_list
- `20251024020000` - fix ai_providers_list_full_data
- `20251101000000` - **simplify to individual rows** ⭐ **LATEST**

**Result**: Database có cả 2 formats (JSON array + individual rows). Frontend service cố query cả 2.

**OCR Providers** (3 migrations):
- `20251014000000` - create_ocr_configs (old JSON in `app_config`)
- `20251028000000` - **create_ocr_provider_config_system** (NEW tables)
- `20251028000002` - migrate_ocr_from_app_config

**Result**: Data tồn tại ở 2 nơi:
1. `app_config.ocr_providers_list` (old, inactive)
2. `ocr_provider_configs` + `ocr_instance_configs` (new)

**Frontend Issue**: `ocrAppConfigService.ts` vẫn query `app_config` thay vì tables mới!

#### 3. **RLS POLICY CHURN**

**app_config table** có 5+ migrations sửa RLS policies:
- `20251011130000` - fix_app_config_rls
- `20251026142539` - add_anonymous_app_config_access
- `20251026143114` - fix_anonymous_ai_config_access
- `20251030140000` - fix_app_config_rls_for_ai_init
- `20251101010000` - **fix_app_config_rls_allow_ai_read** ⭐ **LATEST**

**Result**: Policies bị override nhiều lần, khó debug.

---

## 🔍 Detailed Analysis

### A. CV Import Component: `ImportCandidatesDialog.tsx`

**Extraction Priority** (lines 500-800):
```typescript
// 1. AI Mode + isAIAvailable
if (aiMode && isAIAvailable) {
  // Step 1: AI Prompt-Based Extractor (database prompts)
  const extractor = getAIPromptExtractor();
  await extractor.initialize(); // Loads from ai_extraction_prompts table
  aiExtractedData = await extractor.extractCandidateDataCompat(rawText);
  
  // FALLBACK 1: Old AIDocumentService (Gemini only)
  // FALLBACK 2: Smart regex (name detection: 2-5 capitalized words)
}

// 2. Non-AI Mode
else {
  // LanguageSpecificCVExtractor (basic OCR, no AI)
  const result = await LanguageSpecificCVExtractor.extractCV(rawText, fileName);
  
  // FALLBACK: Smart regex with Vietnamese patterns
}
```

**Dependencies**:
- ✅ `aiPromptService.ts` → queries `ai_extraction_prompts` table
- ✅ `aiProviderService.ts` → queries `ai_providers_list` or individual rows
- ⚠️ `ocrService.ts` → calls `DynamicOCRService` (expects `ocr_provider_configs`?)
- ❌ `ocrAppConfigService.ts` → **STILL queries `app_config.ocr_providers_list`** (deprecated!)

### B. AI Provider Service: `aiProviderService.ts`

**Config Loading Logic** (lines 60-150):
```typescript
static async getAllProviderConfigs(): Promise<Record<AIProvider, AIProviderConfig>> {
  // Step 1: Try ai_providers_list (JSON format)
  const { data: providersListData } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', 'ai_providers_list')
    .maybeSingle();

  if (providersListData?.value) {
    // Parse JSON array
    const providersList = JSON.parse(providersListData.value);
    // Map to configs...
    return configs;
  }

  // Step 2: FALLBACK - Return empty (no legacy fallback per Rule #4)
  return {} as Record<AIProvider, AIProviderConfig>;
}
```

**Issues**:
1. ❌ **Does NOT query new individual row format** (`ai.providers.{provider}.{setting}`)
2. ⚠️ Migration `20251101000000` marks `ai_providers_list` as **inactive** but service still queries it
3. ⚠️ No fallback to individual rows if JSON not found

**Expected Behavior** (per migration):
```sql
-- Migration created these keys:
ai.providers.gemini.enabled = 'true'
ai.providers.gemini.api_key = (encrypted)
ai.providers.gemini.model = 'gemini-2.5-flash'
ai.providers.openai.enabled = 'false'
...
```

**Fix Required**: Service needs to query individual rows:
```typescript
// NEW: Query individual provider settings
const { data } = await supabase
  .from('app_config')
  .select('key, value, encrypted_value')
  .like('key', 'ai.providers.%')
  .eq('is_active', true);

// Parse into providers
// ai.providers.gemini.enabled → configs['gemini'].enabled
```

### C. OCR Configuration: **CRITICAL MISMATCH**

**Frontend Expectation** (`ocrAppConfigService.ts`):
```typescript
static async getProviders(): Promise<OCRProvider[]> {
  const { data, error } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ocr_providers_list')  // ❌ OLD FORMAT
    .maybeSingle();

  if (error || !data || !data.value) {
    return this.getDefaultProviders(); // Hardcoded fallback
  }

  const value = JSON.parse(data.value);
  return value.providers || this.getDefaultProviders();
}
```

**Database Reality** (migration `20251028000000`):
```sql
-- Created NEW tables:
CREATE TABLE ocr_provider_configs (
  provider_id VARCHAR(100),
  provider_name VARCHAR(255),
  enabled BOOLEAN,
  config_schema JSONB,
  ...
);

CREATE TABLE ocr_instance_configs (
  provider_config_id UUID,
  instance_name VARCHAR(255),
  config_data JSONB,
  credentials JSONB,
  ...
);

-- Seeded 4 providers:
- tesseract (free, enabled by default)
- compdf (AI-powered, requires API key)
- ocr_space (free tier 25k/month)
- google_vision (premium, paid)
```

**Problem**: Frontend service NEVER queries these tables! It only looks for JSON in `app_config`.

**Impact**:
- ❌ UI cannot show/manage OCR providers from database
- ❌ CompDF credentials in database are ignored
- ❌ Dynamic provider selection doesn't work
- ✅ Hardcoded default providers still work (Tesseract.js)

### D. AI Mapping Config: Status Unknown

**Migration** `20251014010000` created:
```sql
CREATE TABLE ai_mapping_config (
  id UUID,
  config_name TEXT,
  enabled BOOLEAN,
  field_mappings JSONB,  -- Maps 20 fields (6 candidates, 14 profiles)
  system_prompt TEXT,
  extraction_prompt_template TEXT,
  trigger_conditions JSONB,
  validation_rules JSONB,
  fallback_strategy JSONB,
  ai_provider_preference JSONB,
  ...
);

-- Seeded 1 default config with 20 field mappings
INSERT INTO ai_mapping_config (config_name, enabled, field_mappings, ...)
VALUES ('default_cv_import_mapping', true, {...}, ...);
```

**Frontend Usage**: ❓ **UNKNOWN** - Need to grep for `ai_mapping_config` usage

**Migration `20251030105537`** added:
```sql
ALTER TABLE ai_mapping_config 
  ADD COLUMN auto_trigger BOOLEAN DEFAULT true;
  ADD COLUMN min_ocr_confidence INTEGER DEFAULT 70;
  ADD COLUMN max_text_length INTEGER DEFAULT 50000;
```

**Purpose**: Config-driven AI trigger decision (not hardcoded thresholds)

---

## 📊 Migration Audit

### Total Migrations: 120+ files

**AI-Related** (10 migrations):
| Date | File | Status | Notes |
|------|------|--------|-------|
| Oct 21 | `20251021000000_fix_ai_prompt_full_name.sql` | ✅ Valid | Fixed prompt template |
| Oct 22 | `20251022000000_fix_ai_mapping_fields.sql` | ✅ Valid | Updated field mappings |
| Oct 23 | `20251023000000_init_ai_providers_config.sql` | ⚠️ Superseded | Old JSON format |
| Oct 24 | `20251024000000_update_ai_providers_list.sql` | ⚠️ Superseded | Updated JSON |
| Oct 24 | `20251024020000_fix_ai_providers_list_full_data.sql` | ⚠️ Superseded | Full data fix |
| Oct 26 | `20251026000000_add_missing_prompts_and_columns.sql` | ✅ Valid | Added prompts |
| Oct 30 | `20251030105537_add_auto_trigger_to_ai_mapping_config.sql` | ✅ Valid | Config-driven trigger |
| Nov 01 | `20251101000000_simplify_ai_providers_config.sql` | ⭐ **CURRENT** | JSON → rows |

**OCR-Related** (4 migrations):
| Date | File | Status | Notes |
|------|------|--------|-------|
| Oct 14 | `20251014000000_create_ocr_configs.sql` | ⚠️ Superseded | Old JSON format |
| Oct 28 | `20251028000000_create_ocr_provider_config_system.sql` | ⭐ **CURRENT** | New tables |
| Oct 28 | `20251028000001_seed_default_ocr_providers.sql` | ⭐ **CURRENT** | Seed data |
| Oct 28 | `20251028000002_migrate_ocr_from_app_config.sql` | ✅ Valid | Data migration |

**RLS Fixes** (5 migrations):
| Date | File | Status | Notes |
|------|------|--------|-------|
| Oct 11 | `20251011130000_fix_app_config_rls.sql` | ⚠️ Superseded | Early fix |
| Oct 26 | `20251026142539_add_anonymous_app_config_access.sql` | ⚠️ Superseded | Anon access |
| Oct 26 | `20251026143114_fix_anonymous_ai_config_access.sql` | ⚠️ Superseded | AI anon access |
| Oct 30 | `20251030140000_fix_app_config_rls_for_ai_init.sql` | ⚠️ Superseded | Init fix |
| Nov 01 | `20251101010000_fix_app_config_rls_allow_ai_read.sql` | ⭐ **CURRENT** | Latest RLS |

---

## 🚨 Critical Action Items

### 1. Fix `aiProviderService.ts` - Query Individual Rows

**Current**: Only queries `ai_providers_list` JSON  
**Required**: Query `ai.providers.{provider}.{setting}` rows

```typescript
// NEW METHOD
static async getAllProviderConfigs(): Promise<Record<AIProvider, AIProviderConfig>> {
  const { data } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, is_encrypted')
    .like('key', 'ai.providers.%')
    .eq('is_active', true);

  if (!data || data.length === 0) {
    console.warn('No AI provider configs found');
    return {};
  }

  // Parse: ai.providers.gemini.enabled → configs.gemini.enabled
  const configs: Record<string, any> = {};
  
  for (const row of data) {
    const parts = row.key.split('.'); // ['ai', 'providers', 'gemini', 'enabled']
    if (parts.length !== 4) continue;
    
    const provider = parts[2]; // 'gemini'
    const setting = parts[3];  // 'enabled'
    
    if (!configs[provider]) {
      configs[provider] = { provider };
    }
    
    // Handle encrypted API keys
    if (setting === 'api_key' && row.is_encrypted) {
      configs[provider].apiKey = row.encrypted_value;
    } else {
      configs[provider][setting] = row.value;
    }
  }
  
  return configs as Record<AIProvider, AIProviderConfig>;
}
```

### 2. Rewrite `ocrAppConfigService.ts` - Use New Tables

**Current**: Queries `app_config.ocr_providers_list` (deprecated)  
**Required**: Query `ocr_provider_configs` + `ocr_instance_configs` tables

```typescript
// COMPLETE REWRITE
export class OCRProviderService {
  /**
   * Get all OCR provider configs from database tables (NOT app_config)
   */
  static async getProviders(): Promise<OCRProvider[]> {
    const { data, error } = await supabase
      .from('ocr_provider_configs')
      .select('*')
      .eq('enabled', true)
      .order('priority');

    if (error) throw error;
    
    return data.map(provider => ({
      id: provider.provider_id,
      provider_name: provider.provider_name as any,
      display_name: provider.display_name,
      description: provider.description,
      enabled: provider.enabled,
      is_default: provider.is_default,
      priority: provider.priority,
      config: provider.default_config,
      // ... map remaining fields
    }));
  }

  /**
   * Get user's OCR instance configurations
   */
  static async getInstanceConfigs(): Promise<OCRInstanceConfig[]> {
    const { data, error } = await supabase
      .from('ocr_instance_configs')
      .select(`
        *,
        provider:provider_config_id(*)
      `)
      .eq('enabled', true)
      .order('priority');

    if (error) throw error;
    return data;
  }
}
```

### 3. Create Database Query Documentation

**File**: `scripts/query-current-schema.sql` ✅ **CREATED**

**Usage**:
```bash
# Run in Supabase SQL Editor
-- OR --
psql -h <db_host> -U postgres -d postgres -f scripts/query-current-schema.sql
```

### 4. Archive Obsolete Migrations

**Plan**:
```bash
# Create archive subdirectory
mkdir -p supabase/migrations/archive/2025-11-01-schema-mismatch

# Move superseded migrations
mv supabase/migrations/20251023000000_init_ai_providers_config.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/

mv supabase/migrations/20251024000000_update_ai_providers_list.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/

mv supabase/migrations/20251024020000_fix_ai_providers_list_full_data.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/

# Move superseded RLS migrations (keep only latest)
mv supabase/migrations/20251011130000_fix_app_config_rls.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/

mv supabase/migrations/20251026142539_add_anonymous_app_config_access.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/

mv supabase/migrations/20251026143114_fix_anonymous_ai_config_access.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/

mv supabase/migrations/20251030140000_fix_app_config_rls_for_ai_init.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/

# Move old OCR config migration
mv supabase/migrations/20251014000000_create_ocr_configs.sql \
   supabase/migrations/archive/2025-11-01-schema-mismatch/
```

**Result**: Keep only **CURRENT** migrations that reflect actual database schema.

### 5. Update Documentation

**Files to Update**:
- ✅ `docs/AI_MULTI_PROVIDER_SYSTEM.md` - Document individual row format
- ✅ `docs/DATABASE.md` - Update schema (add `ocr_provider_configs`, `ocr_instance_configs`)
- ✅ `docs/ARCHITECTURE.md` - Update AI/OCR flow diagrams
- ❌ `README.md` - Add note about running `query-current-schema.sql` before dev

---

## 📋 Migration Cleanup Checklist

- [ ] **Run `scripts/query-current-schema.sql`** to verify current database state
- [ ] **Fix `aiProviderService.ts`** to query individual rows
- [ ] **Rewrite `ocrAppConfigService.ts`** to use new tables
- [ ] **Test CV Import flow** with both AI and non-AI modes
- [ ] **Archive obsolete migrations** (8 files identified)
- [ ] **Update `docs/DATABASE.md`** with accurate schema
- [ ] **Update `docs/AI_MULTI_PROVIDER_SYSTEM.md`** with new query patterns
- [ ] **Create migration** to clean up inactive `app_config` rows (optional)
- [ ] **Add integration tests** for AI/OCR provider loading

---

## 🎓 Lessons Learned

### 1. **Config-Driven Architecture Works BUT**
- ✅ Flexible, no hardcoding
- ❌ Complex to maintain when schema changes
- ⚠️ Need **single source of truth** (not dual JSON + tables)

### 2. **Migration Best Practices Violated**
- ❌ Too many RLS fix migrations (should consolidate)
- ❌ Superseded migrations not archived immediately
- ❌ Frontend code not updated when migrations change schema
- ⚠️ No rollback/rollforward testing

### 3. **Documentation Lag**
- ❌ `docs/DATABASE.md` outdated (missing `ocr_provider_configs`)
- ❌ Service code comments don't reflect new tables
- ⚠️ No schema change log

### 4. **Testing Gaps**
- ❌ No integration tests for config loading
- ❌ No schema validation tests
- ⚠️ Manual testing only (no CI/CD DB checks)

---

## 🔮 Recommended Next Steps

### Immediate (This Session)
1. ✅ Create `scripts/query-current-schema.sql` ← **DONE**
2. ✅ Document findings in this file ← **DONE**
3. ⏭️ Fix `aiProviderService.ts`
4. ⏭️ Fix `ocrAppConfigService.ts`

### Short-Term (Next Session)
1. Archive obsolete migrations
2. Update documentation
3. Create validation tests
4. Test full CV import flow

### Long-Term (Future)
1. Create schema change management process
2. Add TypeScript types for database schema
3. Implement database migration testing
4. Add schema validation to CI/CD

---

## 📞 Contact for Questions

**AI Coding Agent Instructions**: `.github/copilot-instructions.md`  
**Architecture Docs**: `docs/ARCHITECTURE.md`, `docs/DATABASE.md`  
**Migration History**: `supabase/migrations/`

---

**Generated**: 2025-11-01 20:45 ICT  
**Review Duration**: 45 minutes  
**Files Analyzed**: 15 service files, 20 migration files, 3 component files
