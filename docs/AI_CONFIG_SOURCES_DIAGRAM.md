# 🗺️ AI Configuration Sources - Sơ đồ luồng

**Created:** 2025-10-26
**Purpose:** Làm rõ AI config lấy từ đâu

---

## 📊 **HIỆN TRẠNG: 2 NGUỒN CONFIG (Gây nhầm lẫn)**

```
┌─────────────────────────────────────────────────────────────────┐
│                     CV IMPORT FLOW                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  User uploads   │
                    │   CHAU_VAN_     │
                    │   LEN_AC.pdf    │
                    └─────────────────┘
                              │
                              ▼
        ┌─────────────────────────────────────────┐
        │  AITriggerDecisionService.shouldUseAI() │
        │  📍 Line: aiTriggerDecisionService.ts:34│
        └─────────────────────────────────────────┘
                              │
        ┌─────────────────────┴──────────────────────┐
        │                                             │
        ▼                                             ▼
┌────────────────────┐                    ┌──────────────────────┐
│ SOURCE 1:          │                    │ SOURCE 2:            │
│ ai_mapping_config  │                    │ app_config table     │
│ table              │                    │                      │
├────────────────────┤                    ├──────────────────────┤
│ ✅ enabled         │                    │ ✅ ai_providers_list │
│ ✅ auto_trigger    │                    │    (JSON array)      │
│ ✅ trigger_cond... │                    │                      │
│ ✅ validation_r... │                    │ Example:             │
│ ✅ fallback_str... │                    │ [                    │
│ ⚠️  ai_provider_.. │◀────NOT USED!      │   {                  │
│    preference      │                    │     "provider":      │
│                    │                    │     "google",        │
│ Contains:          │                    │     "enabled": true, │
│ {                  │                    │     "apiKey": "***"  │
│   "primary": {     │                    │   }                  │
│     "provider":    │                    │ ]                    │
│     "openai",      │                    │                      │
│     "model":       │                    │ 🎯 THIS IS USED!     │
│     "gpt-4o-mini"  │                    │                      │
│   },               │                    │                      │
│   "fallback": {    │                    │                      │
│     "provider":    │                    │                      │
│     "anthropic",   │                    │                      │
│     ...            │                    │                      │
│   }                │                    │                      │
│ }                  │                    │                      │
└────────────────────┘                    └──────────────────────┘
        │                                             │
        │                                             │
        ▼                                             ▼
┌────────────────────┐                    ┌──────────────────────┐
│ dynamicFieldMapper │                    │ aiPromptBased        │
│ .mapCVToDatabase() │                    │ Extractor            │
│                    │                    │ .extractFromCV()     │
│ Uses:              │                    │                      │
│ - validation_rules │                    │ 🎯 ACTUAL AI CALL    │
│ - fallback_values  │                    │ Line: aiPromptBased  │
│                    │                    │ Extractor.ts:28      │
│ NOT extraction!    │                    │                      │
└────────────────────┘                    │ Uses:                │
                                          │ AIConfigService      │
                                          │ .getActiveProvider() │
                                          │                      │
                                          │ → Reads app_config!  │
                                          └──────────────────────┘
                                                      │
                                                      ▼
                                          ┌──────────────────────┐
                                          │ Google Gemini API    │
                                          │ (ACTUAL EXTRACTION)  │
                                          └──────────────────────┘
```

---

## 🎯 **TRẢ LỜI CÂU HỎI:**

### **1. "AI để đọc và phân tích sẽ lấy ở đâu?"**

**Trả lời:** `app_config` table (NOT `ai_mapping_config`)

**Lý do:**
- [aiPromptBasedExtractor.ts:28](../src/services/aiPromptBasedExtractor.ts#L28) gọi `AIConfigService.getActiveProvider()`
- `AIConfigService.getActiveProvider()` đọc từ `app_config` table → column `ai_providers_list`
- Đây là **SOURCE OF TRUTH** cho AI extraction

**Code evidence:**
```typescript
// File: aiPromptBasedExtractor.ts
async initialize(): Promise<void> {
  // ✅ ĐÂY - Lấy từ app_config
  let activeProvider = await AIConfigService.getActiveProvider();

  // NOT from ai_mapping_config ❌

  if (activeProvider.provider !== 'google') {
    throw new Error(`AI Prompt Extractor requires Google provider, but found: ${activeProvider.provider}`);
  }

  this.genAI = new GoogleGenerativeAI(activeProvider.apiKey); // ← Actual API call
}
```

---

### **2. "ai_mapping_config.ai_provider_preference dùng để làm gì?"**

**Trả lời:** KHÔNG DÙNG GÌ CẢ! (Redundant metadata)

**Lý do:**
- Field này tồn tại trong database
- NHƯNG code KHÔNG SỬ DỤNG nó
- [aiPromptBasedExtractor.ts](../src/services/aiPromptBasedExtractor.ts) KHÔNG đọc ai_mapping_config
- Chỉ có [AITriggerDecisionService](../src/services/aiTriggerDecisionService.ts) đọc ai_mapping_config, nhưng KHÔNG dùng `ai_provider_preference`

**Code evidence:**
```typescript
// File: aiTriggerDecisionService.ts
static async shouldUseAI(context: AITriggerContext): Promise<AITriggerResult> {
  const config = await aiMappingConfigService.getActiveConfig();

  // ✅ Uses these fields:
  if (!config.enabled) return { shouldUseAI: false };
  if (!config.auto_trigger) return { shouldUseAI: false };

  // ❌ NEVER uses config.ai_provider_preference
  // Instead, checks app_config:
  const activeProvider = await AIConfigService.getActiveProvider(); // ← app_config
}
```

---

### **3. "UI AI Mapping thì xóa đi?"**

**Trả lời:** XÓA TOÀN BỘ, NHƯNG CÓ EXCEPTION

**Xóa:**
- ❌ [AIMappingConfigPanel.tsx](../src/components/AIMappingConfigPanel.tsx) - UI để edit ai_provider_preference (KHÔNG DÙNG)
- ❌ [AIMappingConfigList.tsx](../src/components/AIMappingConfigList.tsx) - UI list configs (KHÔNG CẦN)
- ❌ UI form để edit `ai_provider_preference`, `field_mappings`, `extraction_prompt_template`

**GIỮ LẠI:**
- ✅ UI để toggle `enabled` / `auto_trigger` (NẾU cần)
- ✅ UI để xem `statistics` (success rate, avg confidence)

**Lý do:**
- User KHÔNG cần edit ai_provider_preference (dùng System Admin → AI Provider Management)
- User KHÔNG cần edit field_mappings (dùng ai_extraction_prompts)
- User CHỈ CẦN toggle ON/OFF auto AI trigger

---

## ✅ **KIẾN TRÚC SAU KHI REFACTOR (Option 3 - Hybrid)**

```
┌─────────────────────────────────────────────────────────────────┐
│                     CV IMPORT FLOW (SIMPLIFIED)                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  User uploads   │
                    │   CV file       │
                    └─────────────────┘
                              │
                              ▼
        ┌─────────────────────────────────────────┐
        │  AITriggerDecisionService.shouldUseAI() │
        └─────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │ ai_mapping_      │
                    │ config (SIMPLE) │
                    ├─────────────────┤
                    │ ✅ enabled       │
                    │ ✅ auto_trigger  │
                    │ ✅ trigger_cond..│
                    │ ✅ validation_r..│
                    │ ✅ fallback_str..│
                    │ ✅ statistics    │
                    │                  │
                    │ ❌ REMOVED:      │
                    │ - field_mappings │
                    │ - ai_provider_.. │
                    │ - system_prompt  │
                    │ - extraction_... │
                    └─────────────────┘
                              │
                ┌─────────────┴─────────────┐
                │                           │
                ▼                           ▼
    ┌──────────────────┐      ┌────────────────────┐
    │ app_config       │      │ ai_extraction_     │
    │                  │      │ prompts            │
    ├──────────────────┤      ├────────────────────┤
    │ 🎯 ai_providers_ │      │ 🎯 full_name       │
    │    list          │      │ 🎯 email           │
    │                  │      │ 🎯 phone           │
    │ [                │      │ 🎯 skills          │
    │   {              │      │ 🎯 ... (13 fields) │
    │     "provider":  │      │                    │
    │     "google",    │      │ Each has:          │
    │     "enabled":   │      │ - prompt_template  │
    │     true,        │      │ - priority         │
    │     "apiKey":    │      │ - is_required      │
    │     "***"        │      │                    │
    │   }              │      │                    │
    │ ]                │      │                    │
    │                  │      │                    │
    │ 🔑 SOURCE OF     │      │ 📝 WHAT TO EXTRACT │
    │    TRUTH         │      │                    │
    └──────────────────┘      └────────────────────┘
                │                           │
                └───────────┬───────────────┘
                            ▼
                ┌──────────────────────┐
                │ aiPromptBased        │
                │ Extractor            │
                │ .extractFromCV()     │
                │                      │
                │ Loads:               │
                │ 1. Provider from     │
                │    app_config        │
                │ 2. Prompts from      │
                │    ai_extraction_    │
                │    prompts           │
                │ 3. Calls Gemini API  │
                └──────────────────────┘
                            │
                            ▼
                ┌──────────────────────┐
                │ Google Gemini API    │
                │ (ACTUAL EXTRACTION)  │
                └──────────────────────┘
```

---

## 🎯 **SUMMARY: Trả lời từng câu hỏi**

| Câu hỏi | Trả lời | Nguồn |
|---------|---------|-------|
| **AI config lấy ở đâu?** | `app_config` table → `ai_providers_list` | [aiPromptBasedExtractor.ts:28](../src/services/aiPromptBasedExtractor.ts#L28) |
| **Prompts lấy ở đâu?** | `ai_extraction_prompts` table (13 prompts) | [aiPromptBasedExtractor.ts:61](../src/services/aiPromptBasedExtractor.ts#L61) |
| **ai_mapping_config.ai_provider_preference dùng gì?** | KHÔNG DÙNG (redundant) | Không có code nào gọi |
| **Xóa UI AI Mapping không?** | ✅ XÓA toàn bộ UI edit field_mappings, ai_provider_preference | [AIMappingConfigPanel.tsx](../src/components/AIMappingConfigPanel.tsx) |
| **Giữ lại gì trong ai_mapping_config?** | ✅ `enabled`, `auto_trigger`, `trigger_conditions`, `validation_rules`, `fallback_strategy`, `statistics` | [aiTriggerDecisionService.ts:34](../src/services/aiTriggerDecisionService.ts#L34) |
| **Xóa table ai_mapping_config không?** | ❌ KHÔNG xóa table, CHỈ xóa các cột thừa | Migration sẽ DROP COLUMN |

---

## 📋 **MIGRATION PLAN (Cụ thể)**

### **Step 1: Drop redundant columns from ai_mapping_config**

```sql
-- Remove duplicate/unused columns
ALTER TABLE ai_mapping_config DROP COLUMN IF EXISTS field_mappings;
ALTER TABLE ai_mapping_config DROP COLUMN IF EXISTS system_prompt;
ALTER TABLE ai_mapping_config DROP COLUMN IF EXISTS extraction_prompt_template;
ALTER TABLE ai_mapping_config DROP COLUMN IF EXISTS ai_provider_preference;

-- Keep valuable columns:
-- ✅ enabled
-- ✅ auto_trigger
-- ✅ trigger_conditions
-- ✅ validation_rules
-- ✅ fallback_strategy
-- ✅ total_mappings, successful_mappings, failed_mappings
-- ✅ avg_confidence_score, last_used_at
```

### **Step 2: Delete UI components**

```bash
# Delete files
rm src/components/AIMappingConfigPanel.tsx
rm src/components/AIMappingConfigList.tsx

# Remove imports from other files
# (Will be done via code refactoring)
```

### **Step 3: Update dynamicFieldMapper.ts**

```typescript
// BEFORE (reads from ai_mapping_config.field_mappings)
const fieldMappings = this.config.field_mappings;

// AFTER (reads from ai_extraction_prompts)
const prompts = await AIPromptService.getActivePrompts();
const fieldMappings = this.buildFieldMappingsFromPrompts(prompts);
```

### **Step 4: Verify app_config has AI provider**

```sql
-- Check current config
SELECT config_value
FROM app_config
WHERE config_key = 'ai_providers_list';

-- Should return:
-- [{"provider": "google", "enabled": true, "apiKey": "***"}]
```

---

## 🚀 **NEXT ACTIONS**

Bạn có 2 options:

### **Option A: Làm ngay (Recommended)** ⭐

1. Tôi tạo migration SQL xóa 4 columns thừa
2. Tôi xóa 2 UI components
3. Tôi update dynamicFieldMapper.ts
4. Test với CHAU_VAN_LEN_AC.pdf
5. **Timeline:** 30 phút

### **Option B: Giữ nguyên tạm thời**

1. Document rõ "ai_provider_preference NOT USED"
2. Làm sau khi test đầy đủ
3. **Timeline:** Không xác định

**Bạn chọn Option A hay B?**
