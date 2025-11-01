# Migration Cleanup Plan - 2025-11-01

## 🎯 Objective
Dọn sạch migrations cũ và đảm bảo database schema đồng bộ với frontend code.

---

## 📋 Phase 1: Archive Obsolete Migrations

### Files to Archive (9 files)

#### AI Provider Migrations (Superseded by `20251101000000`)
```bash
# Archive directory
ARCHIVE_DIR="supabase/migrations/archive/2025-11-01-schema-consolidation"
mkdir -p "$ARCHIVE_DIR"

# Old AI provider configs (JSON format, superseded)
mv supabase/migrations/20251023000000_init_ai_providers_config.sql "$ARCHIVE_DIR/"
mv supabase/migrations/20251024000000_update_ai_providers_list.sql "$ARCHIVE_DIR/"
mv supabase/migrations/20251024020000_fix_ai_providers_list_full_data.sql "$ARCHIVE_DIR/"
```

**Reason**: Migration `20251101000000_simplify_ai_providers_config.sql` replaces all 3:
- Converts `ai_providers_list` JSON → individual rows (`ai.providers.{provider}.{setting}`)
- Marks old JSON format as inactive
- Preserves data for rollback

#### RLS Policy Fixes (Superseded by `20251101010000`)
```bash
# Old RLS policies (keep only latest)
mv supabase/migrations/20251011130000_fix_app_config_rls.sql "$ARCHIVE_DIR/"
mv supabase/migrations/20251026142539_add_anonymous_app_config_access.sql "$ARCHIVE_DIR/"
mv supabase/migrations/20251026143114_fix_anonymous_ai_config_access.sql "$ARCHIVE_DIR/"
mv supabase/migrations/20251030140000_fix_app_config_rls_for_ai_init.sql "$ARCHIVE_DIR/"
```

**Reason**: Migration `20251101010000_fix_app_config_rls_allow_ai_read.sql` is final RLS policy:
- Consolidates all previous policy changes
- Allows anon users to read AI provider configs
- No need for older incremental fixes

#### OCR Config Migration (Superseded by `20251028000000`)
```bash
# Old OCR config (JSON format)
mv supabase/migrations/20251014000000_create_ocr_configs.sql "$ARCHIVE_DIR/"
```

**Reason**: Migration `20251028000000_create_ocr_provider_config_system.sql` replaces it:
- Creates dedicated tables: `ocr_provider_configs`, `ocr_instance_configs`
- Migrates data from `app_config.ocr_providers_list`
- Provides better schema for UI management

#### Duplicate/Redundant Migrations
```bash
# Check for duplicates with git
git log --all --full-history -- "supabase/migrations/*.sql" | grep "duplicate\|redundant"
```

### Archive Manifest
Create `ARCHIVE_DIR/README.md`:
```markdown
# Archived Migrations - 2025-11-01

## Reason
These migrations were superseded by schema consolidation:
- AI providers: JSON → individual rows
- RLS policies: Consolidated into single migration
- OCR config: JSON → dedicated tables

## Rollback Instructions
If needed, restore by:
1. Copy files back to `supabase/migrations/`
2. Run `supabase db reset` (⚠️ CAUTION: Deletes all data)
3. Re-run all migrations

## Files Archived
- 3x AI provider configs (Oct 23-24)
- 4x RLS policy fixes (Oct 11-30)
- 1x OCR config (Oct 14)
- 1x Duplicate migration (TBD)

**Total**: 9 files archived
```

---

## 📋 Phase 2: Fix Frontend Services

### 2.1 Fix `aiProviderService.ts`

**File**: `src/services/aiProviderService.ts`  
**Issue**: Only queries `ai_providers_list` JSON (deprecated)  
**Fix**: Query individual rows (`ai.providers.{provider}.{setting}`)

```typescript
// BEFORE (lines 60-150)
static async getAllProviderConfigs(): Promise<Record<AIProvider, AIProviderConfig>> {
  const { data: providersListData } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', 'ai_providers_list')
    .maybeSingle();

  if (providersListData?.value) {
    const providersList = JSON.parse(providersListData.value);
    // ... parse JSON
  }
  
  return {} as Record<AIProvider, AIProviderConfig>;
}

// AFTER (new implementation)
static async getAllProviderConfigs(): Promise<Record<AIProvider, AIProviderConfig>> {
  // Query individual provider settings
  const { data, error } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, is_encrypted')
    .like('key', 'ai.providers.%')
    .eq('is_active', true);

  if (error) {
    console.error('❌ Failed to fetch AI provider configs:', error);
    return {};
  }

  if (!data || data.length === 0) {
    console.warn('⚠️ No AI provider configs found in database');
    return {};
  }

  // Parse: ai.providers.gemini.enabled → configs.gemini.enabled
  const configs: Record<string, any> = {};
  
  for (const row of data) {
    const parts = row.key.split('.'); // ['ai', 'providers', 'gemini', 'enabled']
    if (parts.length !== 4 || parts[0] !== 'ai' || parts[1] !== 'providers') {
      continue;
    }
    
    const providerId = parts[2]; // 'gemini', 'openai', 'claude'
    const setting = parts[3];    // 'enabled', 'api_key', 'model', etc.
    
    if (!configs[providerId]) {
      configs[providerId] = {
        provider: this.mapProviderName(providerId) || providerId,
        enabled: false,
        apiKey: '',
        endpoint: '',
        model: '',
        temperature: 0.7,
        maxTokens: 4096,
        timeoutMs: 30000
      };
    }
    
    // Handle encrypted API keys
    if (setting === 'api_key') {
      if (row.is_encrypted && row.encrypted_value) {
        configs[providerId].apiKey = row.encrypted_value;
      } else {
        configs[providerId].apiKey = row.value || '';
      }
    } else if (setting === 'enabled') {
      configs[providerId].enabled = row.value === 'true' || row.value === true;
    } else if (setting === 'temperature' || setting === 'max_tokens' || setting === 'timeout_ms') {
      configs[providerId][setting] = parseFloat(row.value) || configs[providerId][setting];
    } else {
      configs[providerId][setting] = row.value;
    }
  }
  
  console.log('✅ Loaded AI provider configs from individual rows:', Object.keys(configs));
  return configs as Record<AIProvider, AIProviderConfig>;
}
```

**Testing**:
```typescript
// Test query in console
const configs = await aiProviderService.getAllProviderConfigs();
console.log('Gemini config:', configs.gemini);
console.log('OpenAI config:', configs.openai);
```

### 2.2 Rewrite `ocrAppConfigService.ts`

**File**: `src/services/ocrAppConfigService.ts`  
**Issue**: Queries `app_config.ocr_providers_list` (deprecated)  
**Fix**: Query `ocr_provider_configs` + `ocr_instance_configs` tables

```typescript
// COMPLETE REWRITE - NEW FILE
/**
 * 🔧 OCR Provider Service (using dedicated tables)
 * 
 * Manages OCR provider configurations from:
 * - ocr_provider_configs (global provider definitions)
 * - ocr_instance_configs (user-specific instances)
 */

import { supabase } from '@/integrations/supabase/client';

export interface OCRProviderConfig {
  id: string;
  providerId: string;
  providerName: string;
  displayName: string;
  description?: string;
  enabled: boolean;
  isDefault: boolean;
  priority: number;
  supportedFormats: string[];
  maxFileSizeMb: number;
  pricingModel: 'free' | 'paid' | 'freemium';
  supportsAI: boolean;
  aiConfidenceThreshold: number;
  configSchema: Record<string, any>;
  defaultConfig: Record<string, any>;
}

export interface OCRInstanceConfig {
  id: string;
  providerConfigId: string;
  instanceName: string;
  instanceDescription?: string;
  configData: Record<string, any>;
  credentials: Record<string, any>;
  enabled: boolean;
  isDefault: boolean;
  priority: number;
  useAIAnalysis: boolean;
  aiProvider: string;
  aiModel: string;
  provider: OCRProviderConfig;
}

export class OCRProviderService {
  /**
   * Get all global OCR provider configurations
   */
  static async getProviders(): Promise<OCRProviderConfig[]> {
    const { data, error } = await supabase
      .from('ocr_provider_configs')
      .select('*')
      .order('priority');

    if (error) {
      console.error('❌ Failed to fetch OCR provider configs:', error);
      throw error;
    }

    return (data || []).map(provider => ({
      id: provider.id,
      providerId: provider.provider_id,
      providerName: provider.provider_name,
      displayName: provider.display_name,
      description: provider.description,
      enabled: provider.enabled,
      isDefault: provider.is_default,
      priority: provider.priority,
      supportedFormats: provider.supported_formats,
      maxFileSizeMb: provider.max_file_size_mb,
      pricingModel: provider.pricing_model,
      supportsAI: provider.supports_ai_analysis,
      aiConfidenceThreshold: provider.ai_confidence_threshold,
      configSchema: provider.config_schema,
      defaultConfig: provider.default_config
    }));
  }

  /**
   * Get active OCR providers (enabled only)
   */
  static async getActiveProviders(): Promise<OCRProviderConfig[]> {
    const { data, error } = await supabase
      .from('ocr_provider_configs')
      .select('*')
      .eq('enabled', true)
      .order('priority');

    if (error) {
      console.error('❌ Failed to fetch active OCR providers:', error);
      throw error;
    }

    return (data || []).map(provider => ({
      id: provider.id,
      providerId: provider.provider_id,
      providerName: provider.provider_name,
      displayName: provider.display_name,
      description: provider.description,
      enabled: provider.enabled,
      isDefault: provider.is_default,
      priority: provider.priority,
      supportedFormats: provider.supported_formats,
      maxFileSizeMb: provider.max_file_size_mb,
      pricingModel: provider.pricing_model,
      supportsAI: provider.supports_ai_analysis,
      aiConfidenceThreshold: provider.ai_confidence_threshold,
      configSchema: provider.config_schema,
      defaultConfig: provider.default_config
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
      .order('priority');

    if (error) {
      console.error('❌ Failed to fetch OCR instance configs:', error);
      throw error;
    }

    return (data || []).map(instance => ({
      id: instance.id,
      providerConfigId: instance.provider_config_id,
      instanceName: instance.instance_name,
      instanceDescription: instance.instance_description,
      configData: instance.config_data,
      credentials: instance.credentials,
      enabled: instance.enabled,
      isDefault: instance.is_default,
      priority: instance.priority,
      useAIAnalysis: instance.use_ai_analysis,
      aiProvider: instance.ai_provider,
      aiModel: instance.ai_model,
      provider: {
        id: instance.provider.id,
        providerId: instance.provider.provider_id,
        providerName: instance.provider.provider_name,
        displayName: instance.provider.display_name,
        description: instance.provider.description,
        enabled: instance.provider.enabled,
        isDefault: instance.provider.is_default,
        priority: instance.provider.priority,
        supportedFormats: instance.provider.supported_formats,
        maxFileSizeMb: instance.provider.max_file_size_mb,
        pricingModel: instance.provider.pricing_model,
        supportsAI: instance.provider.supports_ai_analysis,
        aiConfidenceThreshold: instance.provider.ai_confidence_threshold,
        configSchema: instance.provider.config_schema,
        defaultConfig: instance.provider.default_config
      }
    }));
  }

  /**
   * Get default OCR provider
   */
  static async getDefaultProvider(): Promise<OCRProviderConfig | null> {
    const { data, error } = await supabase
      .from('ocr_provider_configs')
      .select('*')
      .eq('is_default', true)
      .eq('enabled', true)
      .maybeSingle();

    if (error || !data) {
      console.warn('⚠️ No default OCR provider found');
      return null;
    }

    return {
      id: data.id,
      providerId: data.provider_id,
      providerName: data.provider_name,
      displayName: data.display_name,
      description: data.description,
      enabled: data.enabled,
      isDefault: data.is_default,
      priority: data.priority,
      supportedFormats: data.supported_formats,
      maxFileSizeMb: data.max_file_size_mb,
      pricingModel: data.pricing_model,
      supportsAI: data.supports_ai_analysis,
      aiConfidenceThreshold: data.ai_confidence_threshold,
      configSchema: data.config_schema,
      defaultConfig: data.default_config
    };
  }

  /**
   * Update provider configuration
   */
  static async updateProvider(
    providerId: string,
    updates: Partial<OCRProviderConfig>
  ): Promise<void> {
    const { error } = await supabase
      .from('ocr_provider_configs')
      .update({
        enabled: updates.enabled,
        is_default: updates.isDefault,
        priority: updates.priority,
        default_config: updates.defaultConfig,
        updated_at: new Date().toISOString()
      })
      .eq('provider_id', providerId);

    if (error) {
      console.error('❌ Failed to update OCR provider:', error);
      throw error;
    }

    console.log(`✅ Updated OCR provider: ${providerId}`);
  }

  /**
   * Toggle provider enabled status
   */
  static async toggleProvider(providerId: string, enabled: boolean): Promise<void> {
    const { error } = await supabase
      .from('ocr_provider_configs')
      .update({ enabled, updated_at: new Date().toISOString() })
      .eq('provider_id', providerId);

    if (error) {
      console.error('❌ Failed to toggle OCR provider:', error);
      throw error;
    }

    console.log(`✅ ${enabled ? 'Enabled' : 'Disabled'} OCR provider: ${providerId}`);
  }

  /**
   * Set default provider
   */
  static async setDefaultProvider(providerId: string): Promise<void> {
    // Unset all defaults
    await supabase
      .from('ocr_provider_configs')
      .update({ is_default: false });

    // Set new default
    const { error } = await supabase
      .from('ocr_provider_configs')
      .update({ is_default: true, enabled: true })
      .eq('provider_id', providerId);

    if (error) {
      console.error('❌ Failed to set default OCR provider:', error);
      throw error;
    }

    console.log(`✅ Set default OCR provider: ${providerId}`);
  }
}

export const ocrProviderService = new OCRProviderService();
export default OCRProviderService;
```

**Migration Path**:
1. Create new file: `src/services/ocrProviderService.ts`
2. Update imports in components:
   ```typescript
   // OLD
   import { ocrAppConfigService } from '@/services/ocrAppConfigService';
   
   // NEW
   import { ocrProviderService } from '@/services/ocrProviderService';
   ```
3. Delete old file: `src/services/ocrAppConfigService.ts`

---

## 📋 Phase 3: Update Documentation

### 3.1 Update `docs/DATABASE.md`

**Add OCR Tables Section**:
```markdown
## OCR Provider Tables

### `ocr_provider_configs`
Global OCR provider definitions (Tesseract, CompDF, OCR.space, Google Vision).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| provider_id | VARCHAR(100) | Unique provider identifier ('tesseract', 'compdf', etc.) |
| provider_name | VARCHAR(255) | Provider name |
| display_name | VARCHAR(255) | UI display name |
| enabled | BOOLEAN | Global enable/disable |
| is_default | BOOLEAN | Default provider flag |
| priority | INTEGER | Processing priority (lower = higher priority) |
| supported_formats | TEXT[] | Supported file formats |
| config_schema | JSONB | JSON schema for validation |
| default_config | JSONB | Default configuration |

**Seeded Providers**:
- `tesseract` - Tesseract.js (free, client-side, default enabled)
- `compdf` - CompDF AI OCR (paid, requires API key)
- `ocr_space` - OCR.space API (freemium, 25k/month free)
- `google_vision` - Google Cloud Vision (premium, paid)

### `ocr_instance_configs`
User-specific OCR configurations and credentials.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| provider_config_id | UUID | FK to ocr_provider_configs |
| instance_name | VARCHAR(255) | User-defined instance name |
| config_data | JSONB | User's specific config |
| credentials | JSONB | Encrypted API keys |
| enabled | BOOLEAN | Instance enable/disable |
| use_ai_analysis | BOOLEAN | Enable AI post-processing |
| ai_provider | VARCHAR(50) | AI provider ('gemini', 'openai', 'claude') |

**RLS Policies**:
- Authenticated users can read all provider configs
- Users can only manage their own instance configs
- Admins have full access
```

### 3.2 Update `docs/AI_MULTI_PROVIDER_SYSTEM.md`

**Add Section: "Database Schema - Individual Row Format"**:
```markdown
## Database Schema (Current)

### AI Provider Configuration

**Format**: Individual rows in `app_config` table

**Key Pattern**: `ai.providers.{provider_id}.{setting}`

**Example**:
| key | value | encrypted_value | is_encrypted |
|-----|-------|-----------------|--------------|
| ai.providers.gemini.enabled | 'true' | NULL | false |
| ai.providers.gemini.api_key | NULL | 'AIza...' | true |
| ai.providers.gemini.model | 'gemini-2.5-flash' | NULL | false |
| ai.providers.gemini.temperature | '0.7' | NULL | false |
| ai.providers.gemini.max_tokens | '4096' | NULL | false |
| ai.providers.openai.enabled | 'false' | NULL | false |
| ai.providers.openai.api_key | NULL | 'sk-...' | true |
| ai.providers.openai.model | 'gpt-4o-mini' | NULL | false |

**Query Example**:
```typescript
const { data } = await supabase
  .from('app_config')
  .select('key, value, encrypted_value')
  .like('key', 'ai.providers.gemini.%')
  .eq('is_active', true);

// Parse: ai.providers.gemini.enabled → configs.gemini.enabled
```

**Migration**: `20251101000000_simplify_ai_providers_config.sql`
- Converts old `ai_providers_list` JSON array to individual rows
- Preserves existing API keys
- Marks old JSON format as inactive (for rollback)
```

### 3.3 Update `README.md`

**Add Section: "Database Schema Verification"**:
```markdown
## 🔍 Verify Database Schema

Before development, run this script to verify your database schema matches frontend expectations:

```bash
# Connect to Supabase and run schema query
psql -h <your-db-host> -U postgres -d postgres -f scripts/query-current-schema.sql

# OR run in Supabase SQL Editor
```

**Expected Output**:
- `app_config` table with `ai.providers.*` keys
- `ocr_provider_configs` table with 4 seeded providers
- `ai_extraction_prompts` table with active prompts
- RLS policies for authenticated/anon users

If schema doesn't match, run migrations:
```bash
npx supabase db push
```
```

---

## 📋 Phase 4: Testing

### 4.1 Manual Test Plan

**Test 1: AI Provider Loading**
```typescript
// In browser console
import { aiProviderService } from '@/services/aiProviderService';
const configs = await aiProviderService.getAllProviderConfigs();
console.log('AI Providers:', configs);
// Expected: { gemini: {...}, openai: {...}, claude: {...} }
```

**Test 2: OCR Provider Loading**
```typescript
import { ocrProviderService } from '@/services/ocrProviderService';
const providers = await ocrProviderService.getActiveProviders();
console.log('OCR Providers:', providers);
// Expected: [{ providerId: 'tesseract', enabled: true, ... }]
```

**Test 3: CV Import with AI Mode**
1. Navigate to `/candidates`
2. Click "Import Candidates"
3. Enable "AI Mode"
4. Upload a PDF CV
5. Verify:
   - ✅ AI extraction uses Gemini (active provider)
   - ✅ OCR uses Tesseract (default provider)
   - ✅ Fields populated correctly

**Test 4: CV Import without AI Mode**
1. Disable "AI Mode"
2. Upload same PDF CV
3. Verify:
   - ✅ Uses LanguageSpecificCVExtractor (non-AI)
   - ✅ Falls back to regex patterns
   - ✅ Some fields extracted

### 4.2 Integration Tests (Future)

```typescript
// tests/integration/aiProviderService.test.ts
describe('AIProviderService', () => {
  it('should load configs from individual rows', async () => {
    const configs = await aiProviderService.getAllProviderConfigs();
    expect(configs).toHaveProperty('gemini');
    expect(configs.gemini.enabled).toBe(true);
    expect(configs.gemini.apiKey).toBeTruthy();
  });

  it('should handle missing configs gracefully', async () => {
    // Clear all configs
    const configs = await aiProviderService.getAllProviderConfigs();
    expect(configs).toEqual({});
  });
});

// tests/integration/ocrProviderService.test.ts
describe('OCRProviderService', () => {
  it('should load providers from ocr_provider_configs table', async () => {
    const providers = await ocrProviderService.getProviders();
    expect(providers.length).toBeGreaterThan(0);
    expect(providers[0].providerId).toBe('tesseract');
  });

  it('should get default provider', async () => {
    const defaultProvider = await ocrProviderService.getDefaultProvider();
    expect(defaultProvider?.providerId).toBe('tesseract');
  });
});
```

---

## 📅 Timeline

| Phase | Tasks | Duration | Priority |
|-------|-------|----------|----------|
| Phase 1 | Archive migrations | 15 min | 🔴 Critical |
| Phase 2 | Fix services | 45 min | 🔴 Critical |
| Phase 3 | Update docs | 30 min | 🟡 High |
| Phase 4 | Testing | 30 min | 🟡 High |

**Total Estimated Time**: 2 hours

---

## ✅ Completion Checklist

### Phase 1: Archive
- [ ] Create archive directory
- [ ] Move 9 obsolete migrations
- [ ] Create archive README
- [ ] Verify migrations still in correct order

### Phase 2: Fix Services
- [ ] Fix `aiProviderService.ts` (query individual rows)
- [ ] Create new `ocrProviderService.ts`
- [ ] Update imports in components
- [ ] Delete old `ocrAppConfigService.ts`

### Phase 3: Documentation
- [ ] Update `docs/DATABASE.md` (add OCR tables)
- [ ] Update `docs/AI_MULTI_PROVIDER_SYSTEM.md` (individual rows)
- [ ] Update `README.md` (add schema verification)
- [ ] Update `.github/copilot-instructions.md` (if needed)

### Phase 4: Testing
- [ ] Test AI provider loading
- [ ] Test OCR provider loading
- [ ] Test CV import (AI mode)
- [ ] Test CV import (non-AI mode)
- [ ] Test on production database

### Final
- [ ] Commit changes with descriptive message
- [ ] Push to GitHub
- [ ] Deploy to Vercel
- [ ] Monitor logs for errors

---

## 🚨 Rollback Plan

If cleanup causes issues:

1. **Restore archived migrations**:
   ```bash
   cp supabase/migrations/archive/2025-11-01-schema-consolidation/*.sql \
      supabase/migrations/
   ```

2. **Revert service changes**:
   ```bash
   git checkout HEAD~1 src/services/aiProviderService.ts
   git checkout HEAD~1 src/services/ocrAppConfigService.ts
   ```

3. **Reset database** (⚠️ CAUTION: Deletes data):
   ```bash
   npx supabase db reset
   ```

4. **Re-run migrations**:
   ```bash
   npx supabase db push
   ```

---

**Created**: 2025-11-01 20:50 ICT  
**Status**: 📋 Ready for execution  
**Estimated Completion**: 2025-11-01 23:00 ICT
