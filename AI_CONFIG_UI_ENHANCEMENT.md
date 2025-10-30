# AI Configuration UI Enhancement

## 📋 Overview
Enhanced the CV Import Dialog to display comprehensive AI configuration details, making it easier for users to understand the current AI extraction mode and trigger conditions.

## 🎯 Problem Statement
Previously, the import dialog only showed:
- ✅ AI sẵn sàng (google, 12 prompts) - Chế độ Manual

Users had no visibility into:
- Whether auto-trigger mode was enabled
- What the OCR confidence threshold was
- What the max text length limit was
- How to change these settings

## ✨ Solution Implemented

### 1. Enhanced `configStatus` State
**File**: `src/components/ImportCandidatesDialog.tsx`

Added new fields to track full AI configuration:

```typescript
const [configStatus, setConfigStatus] = useState<{
  ai_ready: boolean;
  ai_reason: string;
  provider_name: string | null;
  prompts_count: number;
  auto_trigger: boolean;           // ✨ NEW
  min_ocr_confidence: number | null; // ✨ NEW
  max_text_length: number | null;    // ✨ NEW
}>({
  ai_ready: false,
  ai_reason: 'Checking configuration...',
  provider_name: null,
  prompts_count: 0,
  auto_trigger: false,              // ✨ NEW
  min_ocr_confidence: null,         // ✨ NEW
  max_text_length: null             // ✨ NEW
});
```

### 2. Fetch Full Configuration on Dialog Open
**Lines 190-226**

Updated the `checkAI()` function to:
1. Get basic AI status from `AITriggerDecisionService.getImportConfigStatus()`
2. Fetch full `ai_mapping_config` from `aiMappingConfigService.getActiveConfig()`
3. Extract `auto_trigger`, `min_ocr_confidence`, `max_text_length`

```typescript
// Fetch full mapping config for detailed settings
const { default: aiMappingConfigService } = await import('@/services/aiMappingConfigService');
const mappingConfigResult = await aiMappingConfigService.getActiveConfig();
const mappingConfig = mappingConfigResult.data;

setConfigStatus({
  ai_ready: status.ai.enabled && status.ai.prompts_ready,
  ai_reason: statusMessage,
  provider_name: status.ai.provider,
  prompts_count: status.ai.prompts_count,
  auto_trigger: status.mapping.auto_trigger,
  min_ocr_confidence: mappingConfig?.min_ocr_confidence || null,
  max_text_length: mappingConfig?.max_text_length || null
});
```

### 3. Enhanced AI Status Alert Display
**Lines 1988-2028**

Redesigned the success alert to show:

**Before:**
```
AI System Ready
✅ AI sẵn sàng (google, 12 prompts) - Chế độ Manual
Trích xuất đầy đủ 20 trường từ CV: 6 trường candidates + 14 trường candidate_profiles.
Provider: google | Prompts: 12
```

**After:**
```
AI System Ready
✅ AI sẵn sàng (google, 12 prompts) - Chế độ Manual
Trích xuất đầy đủ 20 trường từ CV: 6 trường candidates + 14 trường candidate_profiles.

────────────────────────────────────
📊 Provider: google
🎯 Prompts: 12
🔄 Mode: Thủ công (Manual)           ← ✨ NEW: Clear Manual vs Auto indicator
📈 Min OCR Confidence: 60%            ← ✨ NEW: Shows trigger threshold
📏 Max Text Length: 50,000 ký tự      ← ✨ NEW: Shows text limit

💡 Để thay đổi chế độ, vào System Admin → AI Mapping Config
```

### 4. Visual Indicators
- **Auto Mode**: Green bold text `Tự động (Auto)` - `text-green-800`
- **Manual Mode**: Orange bold text `Thủ công (Manual)` - `text-orange-700`
- Conditional rendering: Only shows OCR/text limits if configured (not null)
- Border separator for config details section

## 📊 Benefits

### For End Users
1. **Transparency**: Clear visibility into AI configuration state
2. **Guidance**: Knows exactly where to go to change settings (System Admin)
3. **Understanding**: Sees why auto mode may/may not trigger (thresholds)

### For Developers
1. **Debugging**: Easier to diagnose why AI extraction isn't triggering
2. **Config Validation**: Can verify settings without checking database
3. **User Support**: Screenshots now show full config for troubleshooting

## 🔧 Technical Details

### Data Flow
```
Dialog Opens
    ↓
AITriggerDecisionService.getImportConfigStatus()
    ↓ (returns basic status with auto_trigger)
aiMappingConfigService.getActiveConfig()
    ↓ (returns full config with thresholds)
setConfigStatus({ ...all fields })
    ↓
Alert Component Renders with Full Details
```

### Database Tables Used
1. **`app_config`**: AI provider settings (via AIConfigService)
2. **`ai_mapping_config`**: Mapping settings, auto_trigger, thresholds
3. **`ai_prompts`**: Active prompt count (via AIPromptService)

### Services Involved
- `AITriggerDecisionService` - Status checking
- `aiMappingConfigService` - Full config retrieval
- `AIConfigService` - Provider status (indirect)
- `AIPromptService` - Prompt counting (indirect)

## 🧪 Testing Scenarios

### Manual Mode (Current State)
```sql
-- Verify current state
SELECT enabled, auto_trigger, min_ocr_confidence, max_text_length
FROM ai_mapping_config
WHERE id = 1;

-- Expected: enabled=true, auto_trigger=false
```

**Expected UI Display:**
- 🔄 Mode: **Thủ công (Manual)** (orange text)
- Shows min_ocr_confidence if set
- Shows max_text_length if set

### Auto Mode (After Running enable_ai_auto_mode.sql)
```sql
-- Enable auto mode
UPDATE ai_mapping_config
SET auto_trigger = true
WHERE id = 1;
```

**Expected UI Display:**
- 🔄 Mode: **Tự động (Auto)** (green text)
- Shows OCR confidence threshold: 60%
- Shows max text length: 50,000

## 📝 Related Files Modified

1. `src/components/ImportCandidatesDialog.tsx`
   - Lines 112-129: configStatus state definition
   - Lines 190-226: Config fetching logic
   - Lines 1988-2028: Enhanced Alert display

## 🚀 Next Steps

1. **Test the UI Enhancement**
   ```bash
   npm run dev
   # Navigate to Candidate Management → Import button
   # Verify the new config display in the alert
   ```

2. **Switch to Auto Mode** (Optional)
   ```bash
   # Run the SQL script to enable auto mode
   # Then refresh the import dialog to see "Tự động (Auto)"
   ```

3. **Verify in SystemAdmin**
   - Navigate to System Admin → AI Mapping Config
   - Verify the displayed values match what's shown in import dialog

## 🔗 Documentation References

- `docs/AI_AUTO_MODE_GUIDE.md` - Understanding Manual vs Auto mode
- `docs/AI_MAPPING_CONFIG_DEEP_ANALYSIS.md` - Deep dive into ai_mapping_config
- `enable_ai_auto_mode.sql` - Script to enable auto trigger mode
- `check_ai_prompts.sql` - Verify AI configuration

---

**Created**: 2025-01-XX (timestamp of this commit)
**Author**: GitHub Copilot AI Assistant
**Related Issues**: User request for better config visibility in import dialog
