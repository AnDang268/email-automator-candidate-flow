# 📚 Import Config System Documentation

**✅ IMPLEMENTATION STATUS:** COMPLETED (2025-10-26)

**Key Changes:**
- ✅ AITriggerDecisionService fully implemented and integrated
- ✅ All import paths updated (ImportCandidatesDialog, ClientSidePDFParser, EnhancedImportService)
- ✅ UI helper methods added for config status display
- ✅ Removed duplicate ImportConfigChecker service
- ✅ TypeScript compilation passing with no errors

## 🎯 Tổng Quan

Hệ thống import CV sử dụng **3 nguồn config** từ database để quyết định cách xử lý:

### **Config Sources:**

| Source | Table | Purpose | Keys/Fields |
|--------|-------|---------|-------------|
| **AI Provider** | `app_config` | API keys, models, providers | `ai.legacy.enabled`, `ai_providers_list` |
| **OCR Provider** | `app_config` | OCR engines (Tesseract, OCR.space, Google Vision) | `ocr_providers_list` |
| **AI Prompts** | `ai_extraction_prompts` | 8 detailed prompts for fields extraction | `full_name`, `email`, `phone`, etc. |
| **Mapping Config** | `ai_mapping_config` | Workflow, triggers, fallback strategy | `enabled`, `trigger_conditions`, `fallback_strategy` |

---

## 🔧 Config Keys trong `app_config`

### 1. **AI Provider Config (Legacy):**
```sql
-- Toggle AI extraction ON/OFF
'ai.legacy.enabled' = 'true' | 'false'

-- Gemini API key
'ai.legacy.apikey' = 'AIza...'

-- Model to use
'ai.legacy.model' = 'gemini-1.5-flash-latest'

-- Temperature (0.1 for consistent extraction)
'ai.legacy.temperature' = '0.1'

-- Max tokens
'ai.legacy.max_tokens' = '2048'
```

### 2. **AI Providers List (New System):**
```sql
-- Multiple AI providers in one key
'ai_providers_list' = [
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "google",
    model: "gemini-2.5-flash",
    apiKey: "AIza...",
    enabled: true,
    pricing: { input: 0.075, output: 0.3, per: 1000000 }
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    provider: "openai",
    model: "gpt-4o-mini",
    apiKey: "sk-...",
    enabled: false
  },
  ...
]

-- Active provider
'ai.active_provider' = 'gemini-2.5-flash'
```

### 3. **OCR Providers Config:**
```sql
'ocr_providers_list' = {
  "providers": [
    {
      id: "tesseract",
      provider_name: "tesseract",
      display_name: "Tesseract.js",
      enabled: true,
      is_default: true,
      config: {
        language: "vie",
        scale: 4.0,
        confidenceThreshold: 70
      }
    },
    {
      id: "ocr_space",
      provider_name: "ocr_space",
      display_name: "OCR.space API",
      enabled: false,
      config: {
        apiKey: "",
        endpoint: "https://api.ocr.space/parse/image",
        engine: "2",
        monthlyLimit: 25000
      }
    }
  ]
}
```

---

## 🗂️ AI Mapping Config Table

### **Table:** `ai_mapping_config`

```sql
CREATE TABLE ai_mapping_config (
  id UUID PRIMARY KEY,
  config_name TEXT UNIQUE,
  description TEXT,
  enabled BOOLEAN DEFAULT false,

  -- Field mappings (20 fields for candidates + candidate_profiles)
  field_mappings JSONB,

  -- AI prompts
  system_prompt TEXT,
  extraction_prompt_template TEXT,

  -- Trigger conditions
  trigger_conditions JSONB,

  -- Validation rules
  validation_rules JSONB,

  -- Fallback strategy
  fallback_strategy JSONB,

  -- AI provider preference
  ai_provider_preference JSONB,

  -- Text constraints
  max_text_length INTEGER DEFAULT 15000,
  min_ocr_confidence DECIMAL DEFAULT 70,

  -- Statistics
  total_mappings INTEGER,
  successful_mappings INTEGER,
  failed_mappings INTEGER,
  avg_confidence_score DECIMAL,
  last_used_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### **Default Config Structure:**

```json
{
  "config_name": "default_cv_import_mapping",
  "enabled": true,
  "max_text_length": 15000,
  "min_ocr_confidence": 70,

  "trigger_conditions": {
    "auto_trigger": true,
    "min_text_length": 100,
    "trigger_on_import": true,
    "skip_if_fields_exist": true
  },

  "fallback_strategy": {
    "on_ai_failure": "use_regex",
    "on_validation_failure": "use_fallback",
    "on_partial_extraction": "save_available_fields",
    "retry_count": 2,
    "timeout_seconds": 30
  },

  "ai_provider_preference": {
    "primary": {
      "provider": "gemini",
      "model": "gemini-1.5-flash",
      "temperature": 0.1
    },
    "fallback": {
      "provider": "regex",
      "method": "VietnameseCVExtractor"
    }
  },

  "field_mappings": {
    "candidates": {
      "email": { "priority": 1, "required": true, "validation": "email" },
      "phone": { "priority": 2, "required": true, "validation": "phone" },
      "full_name": { "priority": 3, "required": true }
    },
    "candidate_profiles": {
      "current_position": { "priority": 7, "required": false },
      "skills": { "priority": 12, "required": false, "validation": "array" }
    }
  }
}
```

---

## 🔄 Import Flow Decision Tree

```
┌────────────────────────────────────────────────┐
│  1. Upload PDF/CSV File                       │
└──────────────┬─────────────────────────────────┘
               │
               ▼
┌────────────────────────────────────────────────┐
│  2. Extract Text (OCR if image-based)         │
│     Check: ocr_providers_list                 │
└──────────────┬─────────────────────────────────┘
               │
               ▼
┌────────────────────────────────────────────────┐
│  3. Check if AI should be used                │
│     ├─ ai.legacy.enabled = true?              │
│     ├─ ai_extraction_prompts count > 0?       │
│     ├─ ai_mapping_config.enabled = true?      │
│     └─ trigger_conditions met?                │
└──────────────┬─────────────────────────────────┘
               │
       ┌───────┴───────┐
       │               │
   YES │               │ NO
       │               │
       ▼               ▼
┌──────────────┐  ┌──────────────┐
│ AI EXTRACTION│  │REGEX EXTRACT │
│              │  │              │
│ Use Gemini   │  │ Vietnamese   │
│ + 8 Prompts  │  │ CV Extractor │
│              │  │              │
│ Fallback:    │  │ Fast & Free  │
│ → Regex      │  │              │
└──────────────┘  └──────────────┘
       │               │
       └───────┬───────┘
               │
               ▼
┌────────────────────────────────────────────────┐
│  4. Validate & Save to Database               │
└────────────────────────────────────────────────┘
```

---

## 🛠️ How to Use ImportConfigChecker

### **In ImportCandidatesDialog.tsx:**

```typescript
import { ImportConfigChecker } from '@/services/importConfigChecker';

// OLD CODE (INCORRECT):
const aiConfig = await AIConfigService.getConfig();
if (aiMode && isAIAvailable) {
  // Use AI
}

// NEW CODE (CORRECT):
const aiDecision = await ImportConfigChecker.shouldUseAI(rawText, {
  ocrConfidence: 85,
  fileName: file.name
});

if (aiDecision.shouldUse) {
  console.log('✅ Using AI extraction:', aiDecision.reason);
  // Use AIPromptBasedExtractor
} else {
  console.log('⚠️ Using regex extraction:', aiDecision.reason);
  // Use VietnameseCVExtractor
}
```

### **In ClientSidePDFParser.ts:**

```typescript
import { ImportConfigChecker } from '@/services/importConfigChecker';

// After extracting text
const extractedText = await extractTextFromPDF(file);

// Check if AI should be used
const aiDecision = await ImportConfigChecker.shouldUseAI(extractedText);

if (aiDecision.shouldUse) {
  // Use AI-based extraction
  const extractor = getAIPromptExtractor();
  await extractor.initialize();
  return await extractor.extractCandidateDataCompat(extractedText);
} else {
  // Use regex-based extraction
  return VietnameseCVExtractor.extractCandidateInfo(extractedText, fileName);
}
```

---

## 📊 Config Status Display (UI)

### **Get Status for Display:**

```typescript
import { ImportConfigChecker } from '@/services/importConfigChecker';

const status = await ImportConfigChecker.getImportConfigStatus();

console.log(status);
// Output:
{
  ai: {
    enabled: true,
    provider: "Gemini 2.5 Flash",
    prompts_count: 8,
    prompts_ready: true,
    has_api_key: true
  },
  ocr: {
    enabled: true,
    provider: "tesseract",
    config: { language: "vie", scale: 4.0 }
  },
  mapping: {
    configured: true,
    enabled: true,
    auto_trigger: true,
    min_text_length: 100,
    max_text_length: 15000,
    min_ocr_confidence: 70,
    config: { ... }
  }
}
```

### **UI Status Badge:**

```typescript
const statusMessage = await ImportConfigChecker.getStatusMessage();
// Returns: "✅ AI Ready - Gemini 2.5 Flash with 8 prompts"
//      or: "⚠️ AI disabled - using regex extraction only"
```

---

## ✅ Validation & Health Check

```typescript
const validation = await ImportConfigChecker.validateImportSystem();

if (!validation.isValid) {
  console.error('❌ Import system has errors:', validation.errors);
  // Example: ["AI enabled but no API key configured"]
}

if (validation.warnings.length > 0) {
  console.warn('⚠️ Warnings:', validation.warnings);
  // Example: ["Only 6/8 prompts configured - some fields may not be extracted"]
}
```

---

## 🔧 Configuration Priorities

### **AI Provider Check (in order):**

1. **NEW System:** `ai_providers_list` + `ai.active_provider`
2. **Legacy System:** `ai.legacy.enabled` + `ai.legacy.apikey`
3. **Gemini Direct:** `ai.providers.gemini.enabled` + `ai.providers.gemini.api_key`

### **Fallback Cascade:**

```
AI Prompts (Gemini API)
    ↓ (if fails or disabled)
AI Document Service (legacy fallback)
    ↓ (if fails)
Regex Extraction (VietnameseCVExtractor)
    ↓ (always works)
Filename Extraction (last resort)
```

---

## 📝 TODO List for Fixing Import System

### **Files to Update:**

- [x] ✅ Created `src/services/importConfigChecker.ts`
- [ ] Update `src/components/ImportCandidatesDialog.tsx`
  - Line 733: Replace hardcoded `if (aiMode && isAIAvailable)`
  - Use: `const decision = await ImportConfigChecker.shouldUseAI(rawText)`
- [ ] Update `src/services/clientSidePDFParser.ts`
  - Line 118: Replace `VietnameseCVExtractor.extractCandidateInfo()`
  - Add: Check with `ImportConfigChecker.shouldUseAI()` first
- [ ] Update `src/services/enhancedImportService.ts`
  - Line 115: Add config check before `processPDFCV()`
- [ ] Update UI to display config status
  - Show: AI enabled, OCR provider, prompts count
  - Use: `ImportConfigChecker.getImportConfigStatus()`

---

## 🎯 Benefits of Unified Config System

### **Before (Hardcoded):**
```typescript
if (aiMode && isAIAvailable) { ... }
// ❌ Only checks toggle switch
// ❌ Doesn't check prompts exist
// ❌ Doesn't check mapping config
// ❌ Doesn't check text length
// ❌ No cost control
```

### **After (Config-Driven):**
```typescript
const decision = await ImportConfigChecker.shouldUseAI(text, { ocrConfidence });
// ✅ Checks AI provider enabled
// ✅ Checks prompts exist (8 prompts)
// ✅ Checks mapping config enabled
// ✅ Checks trigger conditions (text length, OCR confidence)
// ✅ Cost control (max text length)
// ✅ Returns reason & fallback strategy
```

---

## 🚀 Example: Complete Import Flow

```typescript
async function importCV(file: File) {
  // 1. Extract text
  const text = await extractTextFromPDF(file);

  // 2. Check if AI should be used
  const decision = await ImportConfigChecker.shouldUseAI(text, {
    ocrConfidence: 85,
    fileName: file.name
  });

  console.log(decision.reason);
  // "All checks passed - AI extraction enabled"
  // or "Text too long (16000 chars > 15000 max) - cost control"

  // 3. Extract based on decision
  if (decision.shouldUse) {
    const extractor = getAIPromptExtractor();
    await extractor.initialize(); // Loads 8 prompts from database
    const result = await extractor.extractCandidateDataCompat(text);
    console.log('✅ AI extraction:', result);
  } else {
    const result = VietnameseCVExtractor.extractCandidateInfo(text, file.name);
    console.log('📝 Regex extraction:', result);
  }

  // 4. Save to database
  await saveCandidate(result);
}
```

---

## 📖 References

### Core Services (✅ Implemented)
- **Decision Engine:** `src/services/aiTriggerDecisionService.ts` - Config-driven AI trigger decision
- **AI Config:** `src/services/aiConfigService.ts` - Manages app_config AI provider keys
- **AI Prompts:** `src/services/aiPromptService.ts` - Manages ai_extraction_prompts table
- **AI Mapping Config:** `src/services/aiMappingConfigService.ts` - Manages ai_mapping_config table
- **AI Extractor:** `src/services/aiPromptBasedExtractor.ts` - Uses 8 prompts from database
- **Regex Extractor:** `src/services/vietnameseCVExtractor.ts` - Fallback regex-based extraction

### Import Path Integration (✅ All Updated)
- **Import Dialog:** `src/components/ImportCandidatesDialog.tsx` - Uses AITriggerDecisionService
- **Client-side Parser:** `src/services/clientSidePDFParser.ts` - Config-driven extraction (2 locations)
- **Enhanced Import:** `src/services/enhancedImportService.ts` - Fallback to client-side parser

### Database Migrations
- **AI Mapping:** `supabase/migrations/20251014010000_create_ai_mapping_config.sql`
- **AI Prompts:** `supabase/migrations/20251014020000_create_ai_extraction_prompts.sql`
- **OCR Config:** `supabase/migrations/20250114000000_insert_ocr_providers_appconfig.sql`

### UI Components (✅ Implemented)
- **AI Prompts Manager:** `src/pages/AIPromptManager.tsx` - Manage 8 extraction prompts
- **AI Mapping Config:** `src/pages/AIMappingConfigPage.tsx` - Workflow & trigger config
- **OCR Config:** `src/pages/OCRConfigPage.tsx` - OCR provider management

---

## 🎯 Implementation Summary

### What Was Done (2025-10-26)

1. **Created AITriggerDecisionService** with:
   - `shouldUseAI()` - Main decision engine checking all 4 config sources
   - `getImportConfigStatus()` - UI helper for status display
   - `getStatusMessage()` - Human-readable config status
   - `checkTriggerConditions()` - Validates OCR confidence, text length, complexity

2. **Updated All Import Paths:**
   - ✅ ImportCandidatesDialog.tsx - Lines 67, 173-174, 584-594
   - ✅ ClientSidePDFParser.ts - Lines 117-178, 1119-1175
   - ✅ EnhancedImportService.ts - Already using ClientSidePDFParser (no change needed)

3. **Removed Duplicates:**
   - ❌ Deleted `importConfigChecker.ts` (duplicate functionality)
   - ✅ Consolidated all logic into AITriggerDecisionService

4. **Fixed Vietnamese CV Extraction:**
   - Added CV header patterns to invalid words filter
   - Prevents "Công Hòa Xã Hội Chủ Nghĩa Việt Nam" from being extracted as name

### Cost Control Features
- Max text length: 15,000 chars (prevents expensive API calls)
- Min OCR confidence: 70% (skip AI if OCR quality too low)
- Auto-trigger toggle: Admin can globally disable AI
- Simple CV detection: Skip AI for basic CVs (regex sufficient)

### Fallback Cascade
```
1. Edge Function parse-cv (server-side)
   ↓ (if fails)
2. ClientSidePDFParser → AITriggerDecisionService
   ↓ (if AI enabled)
3. AIPromptBasedExtractor (8 prompts from DB)
   ↓ (if AI disabled or fails)
4. VietnameseCVExtractor (regex)
```

---

**Last Updated:** 2025-10-26
**Status:** ✅ FULLY IMPLEMENTED - All import paths use config-driven AI decision
