# AI Extraction Debug Plan

## 🔴 Current Problem

**Only 2/27 fields filled in `candidate_profiles` after CV import**

### Test Results
- ✅ Migration successful - 22 new columns added to database
- ✅ `raw_text` saved (2050 chars)
- ✅ No 400 errors during insert
- ❌ Only 2 fields filled: `nationality` + `education`
- ❌ Missing 25 fields from 34 AI prompts

### Expected vs Actual
- **Expected:** 34 AI prompts → 27 fields in candidate_profiles
- **Actual:** Only 2 fields filled
- **Database:** Has all 34 prompts (verified via `scripts/check-prompts.ts`)

---

## 🔍 Investigation Findings

### Flow Traced
1. **ImportCandidatesDialog.tsx** (line 669)
   - Calls: `PDFImportFixService.validateAndExtractPDFContent(file, aiMode)`

2. **PDFImportFixService.validateAndExtractPDFContent()**
   - Should call AI extraction with 34 prompts
   - Returns: `enhancedValidation.extractedData`

3. **ImportCandidatesDialog.tsx** (line 771)
   - Gets: `(enhancedData as any).aiExtractionResults || enhancedData`
   - Problem: `aiExtractionResults` likely missing or incomplete

4. **ImportCandidatesDialog.tsx** (line 782)
   - Calls: `dynamicFieldMapper.mapCVToDatabase(mappingContext)`
   - Maps from `extractionData` → database fields

5. **DynamicFieldMapper.mapCVToDatabase()**
   - Does NOT call AI - just maps existing data
   - If `extractionData` only has 2 fields → only 2 fields mapped

### Root Cause Hypothesis

**Option A: AI Batch Extraction Fails**
- `aiPromptBasedExtractor.extractFromCV()` has batch extraction
- If batch fails → falls back to individual calls
- Individual calls may hit 429 rate limit → only 2 fields extracted

**Option B: PDFImportFixService Doesn't Call AI**
- `validateAndExtractPDFContent()` may not call `aiPromptBasedExtractor`
- Only does basic extraction → 2 fields

**Option C: aiExtractionResults Not Propagated**
- AI extracts 34 fields correctly
- But `enhancedData.aiExtractionResults` is undefined
- Falls back to `enhancedData` which only has 2 fields

---

## 🎯 Debug Steps for Next Session

### Step 1: Add Detailed Logging

In `pdfImportFix.ts` → `validateAndExtractPDFContent()`:
```typescript
console.log('🔍 AI Extraction Results:', JSON.stringify(aiExtractionResults, null, 2));
console.log('📊 Extracted fields count:', Object.keys(aiExtractionResults).length);
```

### Step 2: Check aiPromptBasedExtractor Call

Find where `validateAndExtractPDFContent()` calls:
```typescript
const aiResults = await aiPromptBasedExtractor.extractFromCV(cleanText);
```

Verify:
- Is it being called?
- How many fields in `aiResults`?
- Is it hitting 429 rate limit?

### Step 3: Verify Data Propagation

In `ImportCandidatesDialog.tsx` line 771:
```typescript
console.log('🔍 enhancedData keys:', Object.keys(enhancedData));
console.log('🔍 aiExtractionResults keys:', Object.keys(enhancedData.aiExtractionResults || {}));
console.log('🔍 extractionData keys:', Object.keys(extractionData));
```

### Step 4: Check DynamicFieldMapper Input

In `ImportCandidatesDialog.tsx` line 776-780:
```typescript
console.log('🔍 mappingContext.extractedData:', JSON.stringify(extractionData, null, 2));
```

---

## 🔧 Potential Fixes

### Fix A: Ensure AI Extraction Runs
If `validateAndExtractPDFContent()` doesn't call AI:
- Add call to `aiPromptBasedExtractor.extractFromCV()`
- Merge results into `extractedData`

### Fix B: Handle Rate Limit Better
If 429 errors cause incomplete extraction:
- Increase retry delay (already at 48s max)
- Batch prompts differently
- Or show error to user: "Wait 1 minute before importing"

### Fix C: Fix Data Propagation
If AI extracts 34 fields but they're lost:
- Ensure `enhancedData.aiExtractionResults` is set
- Or use `enhancedData` directly if it has all fields

---

## 📋 Files to Check

1. `src/services/pdfImportFix.ts` - Line ~50-200
2. `src/services/aiPromptBasedExtractor.ts` - Line 100-280
3. `src/components/ImportCandidatesDialog.tsx` - Line 669-782
4. `src/services/dynamicFieldMapper.ts` - Line 85-150

---

## ✅ Success Criteria

After fix:
- Import CV "BẠCH TU VAN - AC.pdf"
- Run: `npx tsx scripts/check-imported-candidate.ts`
- **Result:** 20-25/27 fields filled (not just 2!)

---

## 🚀 Next Session Start Here

1. Add logging as described in Step 1-4
2. Import CV again and check console logs
3. Identify which hypothesis (A/B/C) is correct
4. Apply corresponding fix
5. Test and verify 20+ fields filled

---

**Created:** 2025-11-04
**Status:** Investigation in progress
**Priority:** HIGH - Blocking CV import functionality
