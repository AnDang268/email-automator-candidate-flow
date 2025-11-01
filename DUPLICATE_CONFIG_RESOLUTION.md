# 🔄 Duplicate AI Configuration Resolution

**Date:** 2025-11-01
**Issue:** Both `app_config` and `ai_providers_config` contain AI settings
**Status:** 🟡 Requires manual SQL execution

---

## 📋 Problem Summary

### Discovery

User discovered duplicate AI configuration sources:
- ✅ `app_config` table contains AI settings (pattern: `ai.providers.{id}.{setting}`)
- ⚠️ `ai_providers_config` also contains AI settings (21 rows)
- ❓ Question: Which does the system actually use?

### Investigation Results

**Created scripts:**
1. `check-duplicate-ai-configs.ts` - Confirmed 100% duplication (21 rows in both)
2. `check-ai-providers-config-type.ts` - Attempted to determine if VIEW or TABLE via RPC
3. `direct-check-ai-providers-type.ts` - Tried pg_tables/pg_views (blocked by RLS)

**Finding:**
```
✅ ai_providers_config EXISTS
❌ Cannot determine type via REST API (RLS blocks system tables)
✅ Manual SQL required
```

---

## 🎯 Single Source of Truth

### Primary Source: `app_config`

**All services use `app_config`:**

| Service | Table Used | Query Pattern |
|---------|-----------|--------------|
| `simpleAIProviderService` | ✅ app_config | `key LIKE 'ai.providers.%'` |
| `AIConfigService` | ✅ app_config | `key LIKE 'ai.%'` |
| `unifiedAIExtractionService` | ✅ app_config | Via simpleAIProviderService |
| `aiPromptBasedExtractor` | ✅ app_config | Via AIConfigService |

**No service uses `ai_providers_config`** ❌

### Data Structure in app_config

```sql
-- Pattern: ai.providers.{provider_id}.{setting}

ai.providers.gemini.api_key         → (encrypted_value)
ai.providers.gemini.provider_type   → "google"
ai.providers.gemini.enabled         → "true"
ai.providers.gemini.model           → "gemini-2.0-flash-exp"
ai.providers.gemini.max_tokens      → "2048"
ai.providers.gemini.temperature     → "0.3"
ai.providers.gemini.priority        → "1"

ai.providers.openai.api_key         → (encrypted_value)
ai.providers.openai.provider_type   → "openai"
ai.providers.openai.enabled         → "false"
...

ai.providers.claude.api_key         → (encrypted_value)
ai.providers.claude.provider_type   → "anthropic"
ai.providers.claude.enabled         → "false"
...
```

**Total:** 21 rows (3 providers × 7 settings each)

---

## 🔍 Analysis: VIEW vs TABLE

### If `ai_providers_config` is a VIEW

**Verdict:** ✅ **KEEP IT**

**Reasons:**
- Views are read-only → No data duplication
- Queries `app_config` dynamically
- Provides convenient structured access
- No sync issues

**Example VIEW definition:**
```sql
CREATE VIEW ai_providers_config AS
SELECT
  split_part(key, '.', 3) AS provider_id,
  split_part(key, '.', 4) AS setting,
  value,
  data_type,
  is_active
FROM app_config
WHERE key LIKE 'ai.providers.%.%'
  AND is_active = true;
```

### If `ai_providers_config` is a TABLE

**Verdict:** ❌ **DROP IT**

**Reasons:**
- ❌ REDUNDANT - Duplicates data from app_config
- ❌ Causes confusion about source of truth
- ❌ Services don't use it
- ❌ Requires manual sync (error-prone)
- ❌ Wastes storage

**Action:** Drop the table CASCADE

---

## 🛠️ Resolution Steps

### Step 1: Determine Object Type

**Run via Supabase Dashboard → SQL Editor:**

```sql
SELECT
  c.relname as name,
  CASE c.relkind
    WHEN 'r' THEN 'TABLE'
    WHEN 'v' THEN 'VIEW'
    WHEN 'm' THEN 'MATERIALIZED VIEW'
  END as object_type
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = 'ai_providers_config';
```

### Step 2: Execute Resolution Script

**File:** `RESOLVE_DUPLICATE_AI_CONFIGS.sql`

**What it does:**
1. ✅ Identifies object type (TABLE vs VIEW)
2. ✅ Compares data between sources
3. ✅ Shows which services use which source
4. ✅ If TABLE → Creates backup, drops table
5. ✅ If VIEW → Recommends keeping it
6. ✅ Verifies resolution

**To run:**
1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy entire contents of `RESOLVE_DUPLICATE_AI_CONFIGS.sql`
4. Click "Run"
5. Review output in Results/Messages panel

---

## ✅ Expected Outcomes

### If ai_providers_config was a TABLE

**Before:**
```
app_config: 21 rows (ai.providers.%)
ai_providers_config: 21 rows (TABLE)
Status: ❌ Duplicate data
```

**After:**
```
app_config: 21 rows (ai.providers.%)
ai_providers_config: Dropped
Backup: ai_providers_config_backup_20251101 (preserved)
Status: ✅ Single source of truth
```

### If ai_providers_config was a VIEW

**Before:**
```
app_config: 21 rows (ai.providers.%)
ai_providers_config: VIEW (reads from app_config)
Status: ⚠️ Appears duplicate but actually not
```

**After:**
```
app_config: 21 rows (ai.providers.%)
ai_providers_config: VIEW (kept - provides convenient access)
Status: ✅ No duplication (VIEW queries app_config dynamically)
```

---

## 🧪 Verification

After running the resolution script:

### 1. Check app_config still has data

```sql
SELECT COUNT(*) FROM app_config WHERE key LIKE 'ai.providers.%';
-- Expected: 21 rows
```

### 2. Check ai_providers_config status

```sql
SELECT
  tablename,
  schemaname
FROM pg_tables
WHERE tablename = 'ai_providers_config'
UNION ALL
SELECT
  viewname,
  schemaname
FROM pg_views
WHERE viewname = 'ai_providers_config';
```

**Expected outcome (if was TABLE):**
- 0 rows (table removed)
- Backup exists: `ai_providers_config_backup_20251101`

**Expected outcome (if was VIEW):**
- 1 row showing VIEW in public schema

### 3. Test frontend

```bash
# Start dev server
npm run dev
```

1. Open browser → Settings → AI Configuration
2. Should see: Gemini (enabled), OpenAI (disabled), Claude (disabled)
3. Click "Configure" on any provider
4. Should open config dialog
5. Add/edit API key → Save
6. Should save successfully to `app_config`

### 4. Test via script

```bash
npx tsx comprehensive-system-check.ts
```

**Expected output:**
```
✅ AI Providers: 21 configs, 3 providers
   - gemini: enabled (priority 1)
   - openai: disabled
   - claude: disabled
```

---

## 📊 Service Architecture (Confirmed)

### Frontend Components

**Primary:**
- `AIProviderStatusInline.tsx` → Uses `simpleAIProviderService`
- `AIProviderConfigModal.tsx` → Configures via service
- `SystemAdmin.tsx` → Main admin page with AI tab

### Backend Services

**Primary:**
- `simpleAIProviderService.ts` → CRUD for AI providers (queries app_config)
- `AIConfigService.ts` → AI config management (queries app_config)
- `unifiedAIExtractionService.ts` → AI extraction (uses simpleAIProviderService)

**Data flow:**
```
Frontend Component
  ↓
simpleAIProviderService.getProviders()
  ↓
SELECT * FROM app_config WHERE key LIKE 'ai.providers.%'
  ↓
Parse into AIProvider[] objects
  ↓
Return to component
```

---

## 🎯 Recommendations

### Immediate Actions

1. **Run resolution script** (5 minutes)
   - File: `RESOLVE_DUPLICATE_AI_CONFIGS.sql`
   - Location: Supabase Dashboard → SQL Editor

2. **Fix RLS policy** (5 minutes)
   - File: `force-fix-rls.sql`
   - Allows ANON to read AI configs

3. **Test frontend** (10 minutes)
   - Verify providers load
   - Test configure/enable/disable

### Architecture Decision

**Going forward:**

✅ **DO:**
- Use `app_config` for ALL AI provider settings
- Use pattern: `ai.providers.{id}.{setting}`
- Query via `simpleAIProviderService`
- Store encrypted API keys in `encrypted_value` column

❌ **DON'T:**
- Create separate tables for provider configs
- Hardcode provider settings in code
- Query `ai_providers_config` directly (if it's a TABLE)

🟢 **ACCEPTABLE:**
- Keep `ai_providers_config` as VIEW (convenience layer)
- Create other VIEWs for structured queries
- Use views in reports/analytics

---

## 📝 Files Created

| File | Purpose |
|------|---------|
| `check-duplicate-ai-configs.ts` | Initial discovery script |
| `check-ai-providers-config-type.ts` | RPC-based type check |
| `direct-check-ai-providers-type.ts` | Direct pg_tables/pg_views check |
| `RESOLVE_DUPLICATE_AI_CONFIGS.sql` | **Main resolution script** |
| `DUPLICATE_CONFIG_RESOLUTION.md` | This documentation |

---

## 🆘 Troubleshooting

### Issue: Cannot query pg_tables/pg_views via REST API

**Reason:** RLS policies block system table access
**Solution:** Run SQL directly via Supabase Dashboard

### Issue: Script says "object doesn't exist"

**Reason:** May have been removed already
**Solution:** Verify with `SELECT * FROM ai_providers_config LIMIT 1`

### Issue: Backup table creation fails

**Reason:** May already exist from previous run
**Solution:** Drop old backup first: `DROP TABLE ai_providers_config_backup_20251101`

### Issue: Frontend still shows "No providers found"

**Reason:** RLS policy still blocking ANON access
**Solution:** Run `force-fix-rls.sql` to allow ANON to read category='ai'

---

## ✅ Success Criteria

After resolution, you should have:

1. ✅ Single source of truth: `app_config`
2. ✅ No redundant TABLE: `ai_providers_config` (or kept as VIEW)
3. ✅ All services query `app_config`
4. ✅ Frontend loads providers correctly
5. ✅ Can configure providers via UI
6. ✅ RLS policy allows ANON to read AI configs
7. ✅ Import flow works with AI extraction

---

**Status:** Ready for execution
**Next:** Run `RESOLVE_DUPLICATE_AI_CONFIGS.sql` via Supabase Dashboard
**Estimated time:** 5 minutes
**Risk:** Low (creates backup before any drops)
