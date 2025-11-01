# 🎯 Final Setup Guide - AI & OCR Configuration

**Date:** 2025-11-01
**Status:** ✅ Ready for user execution
**Estimated time:** 15-20 minutes

---

## 📋 Executive Summary

This guide provides the complete steps to fix the duplicate AI configuration issue and get your AI/OCR systems fully operational.

### Current Status

| Component | Status | Action Required |
|-----------|--------|----------------|
| AI Configs in `app_config` | ✅ Present (21 rows) | None |
| Duplicate `ai_providers_config` | ⚠️ Exists | Resolve via SQL |
| RLS Policy (ANON access) | ❌ Blocked | Fix via SQL |
| Provider Type configs | ✅ Fixed | None |
| UI Components | ✅ Fixed | None |
| OCR Configuration | ✅ Working | None |

---

## 🚀 Quick Start (3 Steps)

### Step 1: Resolve Duplicate AI Configs (5 min)

**Open:** Supabase Dashboard → SQL Editor
**Run:** [RESOLVE_DUPLICATE_AI_CONFIGS.sql](./RESOLVE_DUPLICATE_AI_CONFIGS.sql)

**What it does:**
1. Checks if `ai_providers_config` is VIEW or TABLE
2. If TABLE → Creates backup and drops it
3. If VIEW → Recommends keeping it
4. Verifies single source of truth

**Expected output:**
```
✅ ai_providers_config is a TABLE/VIEW
✅ Created backup: ai_providers_config_backup_20251101
✅ Dropped table: ai_providers_config
✅ Source of truth: app_config (21 rows)
```

### Step 2: Fix RLS Policy (3 min)

**Open:** Supabase Dashboard → SQL Editor
**Run:** [force-fix-rls.sql](./force-fix-rls.sql)

**What it does:**
1. Drops old RLS policy (blocks ANON from reading AI configs)
2. Creates new policy (allows ANON to read categories: public, system, ai, ocr)
3. Verifies policy creation

**Expected output:**
```
✅ Policy created successfully
```

### Step 3: Test Frontend (5 min)

```bash
# Start dev server
npm run dev
```

1. Open browser → [http://localhost:5173](http://localhost:5173)
2. Go to Settings → AI Configuration tab
3. **Should see:** Gemini (enabled), OpenAI (disabled), Claude (disabled)
4. Click "Configure" on any provider → Should open dialog
5. Add/edit API key → Save → Should succeed

---

## 📊 Detailed Problem Analysis

### Problem 1: Duplicate Data Sources

**Discovery:**
```bash
npx tsx check-duplicate-ai-configs.ts
```

**Result:**
- `app_config`: 21 rows (pattern: `ai.providers.{id}.{setting}`)
- `ai_providers_config`: 21 rows (100% duplicate)
- **All services use:** `app_config` ✅
- **No services use:** `ai_providers_config` ❌

**Resolution:**
- **If TABLE:** Drop it (redundant, causes confusion)
- **If VIEW:** Keep it (read-only convenience layer)

### Problem 2: RLS Policy Blocking ANON

**Discovery:**
```bash
npx tsx debug-rls-issue.ts
```

**Result:**
```
✅ SERVICE ROLE can read: 21 rows (all AI configs)
❌ ANON can read: 0 rows (RLS blocks category='ai')
```

**Root cause:**
Policy only allowed `category IN ('public', 'system')`, but AI configs have `category = 'ai'`

**Resolution:**
Update policy to include `'ai'` and `'ocr'` categories

### Problem 3: Missing Provider Type

**Discovery:**
Services expected `ai.providers.{id}.provider_type` but didn't exist

**Fix applied:**
```bash
npx tsx fix-missing-provider-type.ts
# ✅ Created ai.providers.gemini.provider_type = 'google'
# ✅ Created ai.providers.openai.provider_type = 'openai'
# ✅ Created ai.providers.claude.provider_type = 'anthropic'
```

### Problem 4: UI Syntax Error

**Discovery:**
[AIProviderStatusInline.tsx:467](src/components/ai-config/AIProviderStatusInline.tsx#L467) - Missing function definition line and import

**Fix applied:**
- Added missing `Brain` icon import
- Fixed malformed `getProviderIcon` function definition

---

## 🔧 Architecture & Data Flow

### Single Source of Truth: `app_config`

All AI provider settings stored with pattern:
```
ai.providers.{provider_id}.{setting}
```

**Example:**
```sql
key                              | value              | encrypted_value
---------------------------------|-------------------|------------------
ai.providers.gemini.api_key      | NULL              | <encrypted>
ai.providers.gemini.provider_type| google            | NULL
ai.providers.gemini.enabled      | true              | NULL
ai.providers.gemini.model        | gemini-2.0-flash  | NULL
ai.providers.gemini.temperature  | 0.3               | NULL
ai.providers.gemini.max_tokens   | 2048              | NULL
ai.providers.gemini.priority     | 1                 | NULL
```

### Service Architecture

```
Frontend Component (AIProviderStatusInline.tsx)
  ↓
simpleAIProviderService.getProviders()
  ↓
SELECT * FROM app_config WHERE key LIKE 'ai.providers.%'
  ↓
Parse into AIProvider[] objects
  {
    id: 'gemini',
    name: 'Gemini 2.0 Flash',
    provider: 'google',
    apiKey: '<decrypted>',
    model: 'gemini-2.0-flash-exp',
    enabled: true,
    temperature: 0.3,
    maxTokens: 2048,
    priority: 1
  }
  ↓
Return to component → Render UI
```

### Import Flow with AI/OCR

```
📄 User uploads CV PDF
  ↓
🔍 File Type Detection
  ↓
📷 OCR Processing (if image-based PDF)
  ├─ dynamicOCRService
  ├─ Queries: ocr_provider_configs + ocr_instance_configs
  ├─ Multi-provider fallback
  └─ Returns plain text
  ↓
🤖 AI Extraction (if auto_trigger=true)
  ├─ simpleAIProviderService.getActiveProvider()
  ├─ Queries: app_config (pattern: ai.providers.%)
  ├─ aiPromptBasedExtractor
  └─ Structured data extraction
  ↓
🗺️ Field Mapping
  ├─ dynamicFieldMapper
  ├─ ai_mapping_config rules
  └─ fuzzyValidator
  ↓
💾 Save to Database
  ├─ candidateService.create()
  └─ Saves: candidate + ai_confidence_score + processing_metadata
```

---

## 📁 Files Created

### Scripts

| File | Purpose | Status |
|------|---------|--------|
| `comprehensive-system-check.ts` | Full system check (database + services) | ✅ Ready |
| `check-duplicate-ai-configs.ts` | Identify duplicate sources | ✅ Ready |
| `check-ai-providers-config-type.ts` | Determine VIEW vs TABLE | ✅ Ready |
| `direct-check-ai-providers-type.ts` | Alternative type check | ✅ Ready |
| `fix-missing-provider-type.ts` | Add provider_type configs | ✅ Executed |
| `debug-rls-issue.ts` | Diagnose RLS policy | ✅ Ready |

### SQL Files

| File | Purpose | Status |
|------|---------|--------|
| `RESOLVE_DUPLICATE_AI_CONFIGS.sql` | **Main: Fix duplicate configs** | ⚠️ **RUN THIS** |
| `force-fix-rls.sql` | **Main: Fix RLS policy** | ⚠️ **RUN THIS** |
| `fix-duplicate-ai-configs.sql` | Alternative resolution script | ✅ Ready |

### Documentation

| File | Purpose |
|------|---------|
| `DUPLICATE_CONFIG_RESOLUTION.md` | Complete duplicate resolution guide |
| `FIX_REPORT.md` | What was fixed + manual steps |
| `UI_FIX_AND_GUIDE.md` | User guide for UI configuration |
| `SYSTEM_REVIEW_REPORT.md` | Comprehensive system review |
| `REVIEW_SUMMARY.md` | Executive summary |
| `FINAL_SETUP_GUIDE.md` | This file (complete setup guide) |

### Code Fixes

| File | Issue | Fix |
|------|-------|-----|
| [AIProviderStatusInline.tsx](src/components/ai-config/AIProviderStatusInline.tsx) | Missing `Brain` import, malformed function | ✅ Fixed |
| Database: `app_config` | Missing provider_type configs | ✅ Fixed |

---

## ✅ Verification Checklist

After running Steps 1-3, verify:

### 1. Database Check

```bash
npx tsx comprehensive-system-check.ts
```

**Expected:**
```
✅ AI Providers: 21 configs, 3 providers
   - gemini: enabled (has API key, priority 1)
   - openai: disabled
   - claude: disabled

✅ OCR Providers: 4 configs, 4 instances
   - comppdf: enabled
   - tesseract: enabled
   - ocr_space: disabled
   - google_vision: disabled

✅ ANON can read AI configs: YES (19+ rows)
```

### 2. RLS Policy Check

```bash
npx tsx debug-rls-issue.ts
```

**Expected:**
```
✅ ANON can read 19+ rows with category='ai'
✅ RLS policy allows: public, system, ai, ocr
```

### 3. Frontend Check

**URL:** http://localhost:5173/settings

**AI Configuration Tab:**
- [ ] Loads without errors
- [ ] Shows 3 providers (Gemini, OpenAI, Claude)
- [ ] Gemini shows "Configured" badge (if API key present)
- [ ] Can click "Configure" → Dialog opens
- [ ] Can edit API key → Save → Success toast
- [ ] Can toggle enable/disable → Updates immediately
- [ ] Active provider badge shows correct ID

**OCR Configuration Tab:**
- [ ] Loads without errors
- [ ] Shows 4 providers (CompPDF, Tesseract, OCR.space, Google Vision)
- [ ] Can configure each provider
- [ ] Can toggle enable/disable

### 4. Import Flow Test

1. Go to Candidates page
2. Click "Import" → "Import from File"
3. Upload test CV PDF
4. Watch progress:
   - [ ] File uploaded
   - [ ] OCR processing (if image-based)
   - [ ] AI extraction (if auto-trigger enabled)
   - [ ] Field mapping
   - [ ] Candidate created
5. Check candidate record:
   - [ ] Has `ai_confidence_score`
   - [ ] Has `processing_metadata`

---

## 🆘 Troubleshooting

### Issue: Frontend shows "No AI providers found"

**Diagnosis:**
```bash
npx tsx debug-rls-issue.ts
```

**If output shows:**
```
❌ ANON can read 0 rows with category='ai'
```

**Solution:** Run `force-fix-rls.sql` in Supabase Dashboard

---

### Issue: Provider shows "Setup required" despite having API key

**Diagnosis:**
- API key might be in `value` instead of `encrypted_value`
- Provider type might be missing

**Solution:**
```bash
npx tsx comprehensive-system-check.ts
# Check which column has the API key

# If in wrong column, update via Supabase Dashboard:
UPDATE app_config
SET encrypted_value = value, value = NULL
WHERE key LIKE 'ai.providers.%.api_key';
```

---

### Issue: Duplicate configs still showing

**Diagnosis:**
```bash
npx tsx check-duplicate-ai-configs.ts
```

**Solution:**
1. Run `RESOLVE_DUPLICATE_AI_CONFIGS.sql`
2. If it's a VIEW → No action needed (VIEW is ok)
3. If it's a TABLE → Script will drop it automatically

---

### Issue: TypeScript errors after fixes

**Solution:**
```bash
# Clear build cache
rm -rf node_modules/.vite
npm run build

# If errors persist, check:
npx tsc --noEmit --project .
```

---

## 📌 Next Steps (After Setup)

### Short-term (Optional)

1. **Add AI Prompts** (if using prompt-based extraction)
   - Insert prompts into `app_config` with pattern `ai.prompts.{name}`
   - Or create dedicated `ai_prompts` table

2. **Fix ai_mapping_config queries** (if using field mapping)
   - Review `aiMappingConfigService.ts`
   - Update queries to match actual schema

3. **Test full import pipeline**
   - Upload various CV formats (PDF, image, text)
   - Verify OCR → AI → Mapping → Save flow

### Long-term (Maintenance)

1. **Migration Cleanup**
   - Execute `cleanup-migrations.sh`
   - Archive ~100 old migration files

2. **Remove Duplicate Components**
   - See list in `SYSTEM_REVIEW_REPORT.md`
   - Remove 10+ redundant components

3. **Add Monitoring**
   - Log AI/OCR usage metrics
   - Track confidence scores
   - Monitor API costs

---

## 📞 Support

### If Issues Persist

1. **Check logs:**
   ```bash
   # Browser console
   # Network tab for API calls
   # Server logs: npm run dev
   ```

2. **Run diagnostics:**
   ```bash
   npx tsx comprehensive-system-check.ts
   npx tsx debug-rls-issue.ts
   npx tsx check-duplicate-ai-configs.ts
   ```

3. **Review documentation:**
   - `DUPLICATE_CONFIG_RESOLUTION.md` - Duplicate config details
   - `SYSTEM_REVIEW_REPORT.md` - Complete system analysis
   - `FIX_REPORT.md` - What was fixed

### Contact

- **GitHub Issues:** (if applicable)
- **Project Documentation:** `docs/` folder
- **Database Schema:** `.claude/alltable`

---

## 🎉 Success Criteria

Your system is ready when:

1. ✅ `ai_providers_config` resolved (TABLE dropped or VIEW kept)
2. ✅ RLS policy allows ANON to read AI/OCR configs
3. ✅ Frontend loads providers without errors
4. ✅ Can configure providers via UI
5. ✅ Can enable/disable providers
6. ✅ Import flow works end-to-end
7. ✅ No TypeScript/runtime errors

---

**Last updated:** 2025-11-01
**Estimated setup time:** 15-20 minutes
**Risk level:** Low (all scripts create backups)
**Status:** ✅ Ready for execution
