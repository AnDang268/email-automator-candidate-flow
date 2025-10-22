# Refactoring Plan: GeminiAIService → AIService

**Date**: 2025-10-22
**Status**: 🟡 Planning Phase
**Objective**: Rename GeminiAIService to generic AIService to support multi-provider AI (Gemini, OpenAI, Claude)

---

## 📋 Impact Analysis Summary

### ✅ Safe Areas (No Database Changes Required)

**Database Config Keys** - Already provider-agnostic:
- ✅ `ai.gemini.enabled` - Specific to Gemini, but OK to keep
- ✅ `ai.gemini.api_key` - Specific to Gemini, but OK to keep
- ✅ `ai.legacy.*` - Legacy config keys, no changes needed
- ✅ `ai_providers_list` - Already supports multi-provider (google, openai, anthropic)
- ✅ `ai.active_provider` - Already generic

**Migration Files**:
- ✅ `20251014010000_create_ai_mapping_config.sql` - Already uses generic "ai_provider_preference" with multi-provider support (openai, anthropic, gemini)

### ⚠️ Files Requiring Updates

#### **1. Service Files** (3 files)
Files that import `GeminiAIService`:
- `src/services/shareLinkParserService.ts` - Line 9
- `src/services/enhancedEmailTemplateService.ts` - Line 11
- `src/services/aiEmailContentGenerator.ts` - Line 13, 389

#### **2. Component Files** (1 file)
- `src/components/ImportCandidatesDialog.tsx` - Uses `GeminiExtractionResult` type

#### **3. Service Implementation** (1 file)
- `src/services/cvMappingService.ts` - Uses `GeminiCandidateData`, `GeminiProfileData`, `GeminiExtractionResult`

#### **4. Main Service File** (1 file)
- `src/services/geminiAIService.ts` - Rename to `aiService.ts`

#### **5. Documentation Files** (4 files - Low Priority)
- `.claude/FIXLIST_CV_IMPORT_ISSUES.md`
- `.claude/ARCHITECTURE_COMPLIANCE_ANALYSIS.md`
- `docs/archive/misc/SHARELINK_READER_MODULE.md`
- `docs/archive/misc/SERVICE_ARCHITECTURE.md`

---

## 🎯 Refactoring Strategy

### Phase 1: Rename Types & Interfaces ✅

**Current**:
```typescript
export interface GeminiCandidateData { ... }
export interface GeminiProfileData { ... }
export interface GeminiExtractionResult { ... }
export class GeminiAIService { ... }
```

**New**:
```typescript
export interface AICandidateData { ... }
export interface AIProfileData { ... }
export interface AIExtractionResult { ... }
export class AIService implements IAIService { ... }
```

**Legacy Support** (Optional - for backward compatibility):
```typescript
// @deprecated Use AICandidateData instead
export type GeminiCandidateData = AICandidateData;
// @deprecated Use AIProfileData instead
export type GeminiProfileData = AIProfileData;
// @deprecated Use AIExtractionResult instead
export type GeminiExtractionResult = AIExtractionResult;
```

---

### Phase 2: Update Service Implementation

**File**: `src/services/geminiAIService.ts` → `src/services/aiService.ts`

**Changes**:
1. Rename class: `GeminiAIService` → `AIService`
2. Implement `IAIService` interface from `core/interfaces.ts`
3. Add provider switching logic using `AIConfigService.getProvider()`
4. Keep current Gemini implementation as default
5. Add OpenAI and Claude support (stub methods with TODO)

**Implementation Plan**:
```typescript
export class AIService implements IAIService {
  /**
   * Extract structured data using configured AI provider
   * Supports: Gemini (default), OpenAI, Claude
   */
  static async extractStructuredData(
    extractedText: string,
  ): Promise<AIExtractionResult> {
    const provider = await AIConfigService.getActiveProvider();

    switch (provider?.provider) {
      case 'google':
        return this.extractWithGemini(extractedText);
      case 'openai':
        return this.extractWithOpenAI(extractedText);
      case 'anthropic':
        return this.extractWithClaude(extractedText);
      default:
        // Fallback to Gemini if no provider configured
        return this.extractWithGemini(extractedText);
    }
  }

  private static async extractWithGemini(text: string): Promise<AIExtractionResult> {
    // Current implementation (keep as-is)
  }

  private static async extractWithOpenAI(text: string): Promise<AIExtractionResult> {
    // TODO: Implement OpenAI extraction
    throw new Error('OpenAI provider not yet implemented');
  }

  private static async extractWithClaude(text: string): Promise<AIExtractionResult> {
    // TODO: Implement Claude extraction
    throw new Error('Anthropic provider not yet implemented');
  }
}
```

---

### Phase 3: Update Imports Across Codebase

**Files to Update** (6 total):

1. **src/services/shareLinkParserService.ts**
   ```diff
   - import { GeminiAIService } from './geminiAIService';
   + import { AIService } from './aiService';
   ```

2. **src/services/enhancedEmailTemplateService.ts**
   ```diff
   - import { GeminiAIService } from './geminiAIService';
   + import { AIService } from './aiService';
   ```

3. **src/services/aiEmailContentGenerator.ts**
   ```diff
   - import { GeminiAIService } from './geminiAIService';
   + import { AIService } from './aiService';

   - const aiResult = await GeminiAIService.extractStructuredData(context);
   + const aiResult = await AIService.extractStructuredData(context);
   ```

4. **src/components/ImportCandidatesDialog.tsx**
   ```diff
   - import type { GeminiExtractionResult } from '@/services/geminiAIService';
   + import type { AIExtractionResult } from '@/services/aiService';

   - const result: GeminiExtractionResult = ...
   + const result: AIExtractionResult = ...
   ```

5. **src/services/cvMappingService.ts**
   ```diff
   - import type { GeminiCandidateData, GeminiProfileData, GeminiExtractionResult } from './geminiAIService';
   + import type { AICandidateData, AIProfileData, AIExtractionResult } from './aiService';
   ```

---

### Phase 4: Update IAIService Interface

**File**: `src/services/core/interfaces.ts`

**Current**:
```typescript
export interface IAIService {
  generateContent(prompt: string, context?: Record<string, unknown>): Promise<ServiceResult<string>>;
  extractInformation(text: string, schema: Record<string, unknown>): Promise<ServiceResult<Record<string, unknown>>>;
  translateText(text: string, targetLanguage: string): Promise<ServiceResult<string>>;
  updateConfig(config: Record<string, unknown>): Promise<ServiceResult<void>>;
}
```

**Needs**: Add `extractStructuredData` method to match current implementation:
```typescript
export interface IAIService {
  // Existing methods...

  // CV Extraction
  extractStructuredData(extractedText: string): Promise<AIExtractionResult>;
}
```

---

### Phase 5: Update Documentation (Low Priority)

Files to update references:
- `.claude/FIXLIST_CV_IMPORT_ISSUES.md`
- `.claude/ARCHITECTURE_COMPLIANCE_ANALYSIS.md`
- `docs/archive/misc/SHARELINK_READER_MODULE.md`
- `docs/archive/misc/SERVICE_ARCHITECTURE.md`

---

## ⚙️ Implementation Order

### Step 1: Rename File & Class ✅
- [ ] Rename `geminiAIService.ts` → `aiService.ts`
- [ ] Rename class `GeminiAIService` → `AIService`
- [ ] Rename interfaces `Gemini*` → `AI*`
- [ ] Add legacy type aliases for backward compatibility

### Step 2: Add Provider Switching Logic ✅
- [ ] Add `extractWithGemini()` private method (move current logic)
- [ ] Add `extractWithOpenAI()` stub
- [ ] Add `extractWithClaude()` stub
- [ ] Update `extractStructuredData()` to switch providers

### Step 3: Update Imports (6 files) ✅
- [ ] Update `shareLinkParserService.ts`
- [ ] Update `enhancedEmailTemplateService.ts`
- [ ] Update `aiEmailContentGenerator.ts`
- [ ] Update `ImportCandidatesDialog.tsx`
- [ ] Update `cvMappingService.ts`
- [ ] Update `core/interfaces.ts`

### Step 4: Test All AI Features ✅
- [ ] Test CV import with Gemini (should work as before)
- [ ] Test email content generation
- [ ] Test share link parsing
- [ ] Verify error handling

### Step 5: Update Documentation ✅
- [ ] Update `.claude/` docs
- [ ] Update `docs/` files
- [ ] Add migration notes

---

## 🧪 Testing Checklist

### Critical Features to Test:
1. ✅ **CV Import** - Upload CV → Extract data → Preview → Import
2. ✅ **Email Content Generation** - Generate AI email content
3. ✅ **Share Link Parsing** - Parse share links with AI
4. ✅ **Error Handling** - Test with AI disabled, invalid keys

### Test Cases:
```typescript
// Test 1: CV Import with Gemini (current provider)
- Upload: "7. CHAU_VAN_LEN_AC.pdf"
- Verify: Name = "CHÂU VĂN LÊN" (not job title)
- Verify: Database insert successful

// Test 2: AI Provider Switching
- Change active provider in database
- Verify: System detects provider correctly
- Verify: Fallback to Gemini if provider not implemented

// Test 3: Error Handling
- Disable AI in config
- Verify: Graceful error message
- Verify: System doesn't crash
```

---

## 🔒 Safety Measures

### Backward Compatibility:
```typescript
// Keep deprecated types for 1 version
/** @deprecated Use AICandidateData instead */
export type GeminiCandidateData = AICandidateData;
/** @deprecated Use AIProfileData instead */
export type GeminiProfileData = AIProfileData;
/** @deprecated Use AIExtractionResult instead */
export type GeminiExtractionResult = AIExtractionResult;
```

### Database Safety:
- ✅ No database schema changes required
- ✅ Config keys remain unchanged
- ✅ Existing data unaffected

### Rollback Plan:
1. Git revert commit
2. No database rollback needed (no schema changes)
3. No config cleanup needed

---

## 📊 Impact Assessment

### High Impact (Must Test):
- ✅ CV Import functionality
- ✅ Email content generation
- ✅ Share link parsing

### Medium Impact:
- ⚠️ Type checking in TypeScript
- ⚠️ IDE autocomplete

### Low Impact:
- ℹ️ Documentation
- ℹ️ Archive files

---

## ✅ Success Criteria

- [ ] All imports updated successfully
- [ ] TypeScript compiles without errors
- [ ] CV import works with existing CVs
- [ ] Email generation works
- [ ] Share link parsing works
- [ ] No console errors
- [ ] Tests pass (if any)
- [ ] Documentation updated

---

## 🚨 Risk Assessment

### Risks:
1. **Breaking Changes**: Type errors in components using old types
   - Mitigation: Add deprecated type aliases

2. **Runtime Errors**: Service not found at new path
   - Mitigation: Update all imports in one commit

3. **Database Mismatch**: Config keys referencing old service
   - Risk Level: LOW (config is already generic)

### Rollback Trigger:
- CV import fails
- Email generation breaks
- TypeScript compilation errors
- Critical features broken

---

**Last Updated**: 2025-10-22
**Author**: Claude Code
**Status**: 🟡 Ready for Implementation
