# 🚀 Batch CV Import - Complete Solution

**Created:** 2025-10-26
**Status:** Implementation Plan
**Purpose:** Giải quyết import nhiều CV cùng lúc với AI extraction chính xác

---

## 📋 **CURRENT STATE ANALYSIS**

### **✅ Đã có (Working):**

1. **Batch Processing Logic** ✅
   - File: [ImportCandidatesDialog.tsx:535-1227](../src/components/ImportCandidatesDialog.tsx#L535)
   - Sequential processing: `for (fileIndex = 0; fileIndex < selectedFiles.length; fileIndex++)`
   - Progress tracking per file
   - Toast notifications per file + final summary

2. **Batch UI Components** ✅
   - Multiple file selection (line 1859-1900)
   - Progress overview (line 1981-1995)
   - Real-time file status (line 2038-2080)
   - Detailed results (line 2178-2205)

3. **State Management** ✅
   ```typescript
   const [selectedFiles, setSelectedFiles] = useState<File[]>([]); // Line 100
   const [currentFileIndex, setCurrentFileIndex] = useState(0);    // Line 101
   const [fileResults, setFileResults] = useState<...>([]);        // Line 102
   ```

### **❌ Vấn đề (Problems):**

1. **AI Extraction Accuracy** ❌
   - Screenshot shows: Phone & Address MISSING
   - File: `CHAU_VAN_LEN_AC.pdf`
   - Expected: Phone "0932.790.890", Address "TP.HCM"
   - Actual: Empty fields

2. **Preview Dialog Missing for Batch** ❌
   - Single file: Shows preview before import
   - Multiple files: No preview, no manual correction

3. **Error Handling** ⚠️
   - Fails silently for some files
   - No retry mechanism
   - No manual fallback

---

## 🎯 **SOLUTION: 3-Phase Approach**

### **Phase 1: Fix AI Extraction Accuracy** ⭐ PRIORITY

**Problem:** Phone & Address not extracted from CHAU_VAN_LEN_AC.pdf

**Root Cause Analysis:**

1. **Check prompts:**
   ```sql
   SELECT field_name, prompt_template
   FROM ai_extraction_prompts
   WHERE field_name IN ('phone', 'address', 'date_of_birth')
   ORDER BY priority;
   ```

2. **Test AI extraction:**
   - Use [aiPromptBasedExtractor.ts](../src/services/aiPromptBasedExtractor.ts)
   - Add debug logging for raw AI response
   - Check if AI returns data but validation fails

**Solution:**

```typescript
// File: src/services/aiPromptBasedExtractor.ts
// Add detailed logging AFTER AI call

const batchResults = await this.extractAllFieldsBatch(cvText);

// 🔍 DEBUG: Log raw AI response
console.log('🤖 Raw AI Response:', {
  full_name: batchResults.full_name?.value,
  email: batchResults.email?.value,
  phone: batchResults.phone?.value,
  address: batchResults.address?.value,
  date_of_birth: batchResults.date_of_birth?.value,
});

// 🔍 DEBUG: Check FuzzyValidator corrections
for (const field of ['full_name', 'email', 'phone', 'address']) {
  const fuzzyResult = FuzzyValidator.validate(field, batchResults[field]?.value, cvText);
  console.log(`🔧 Fuzzy validation ${field}:`, {
    original: batchResults[field]?.value,
    corrected: fuzzyResult.correctedValue,
    confidence: fuzzyResult.confidence,
  });
}
```

**Action Items:**
1. ✅ Add debug logging to aiPromptBasedExtractor
2. ✅ Test with CHAU_VAN_LEN_AC.pdf
3. ✅ Check if prompts need improvement
4. ✅ Verify FuzzyValidator is working

---

### **Phase 2: Batch Import with Preview** ⭐⭐

**Problem:** No preview for batch imports (can't correct errors before saving)

**Solution:** Add "Batch Preview Mode"

**UI Flow:**
```
┌─────────────────┐
│ 1. User selects │
│    10 CVs       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 2. Extract all  │
│    (AI + OCR)   │ ← Sequential processing
│    Show progress│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 3. BATCH PREVIEW│ ← NEW FEATURE
│    - Table view │
│    - Edit cells │
│    - Flag errors│
└────────┬────────┘
         │
    ┌────┴────┐
    │ User    │
    │ reviews │
    │ & edits │
    └────┬────┘
         │
         ▼
┌─────────────────┐
│ 4. Bulk Save    │
│    - All valid  │
│    - Skip errors│
└─────────────────┘
```

**Implementation:**

```typescript
// New component: BatchPreviewTable.tsx
interface BatchPreviewRow {
  fileName: string;
  extractedData: {
    full_name: string;
    email: string;
    phone: string;
    address: string;
    // ... other fields
  };
  confidence: number;
  warnings: string[];
  status: 'valid' | 'warning' | 'error';
}

export function BatchPreviewTable({
  rows,
  onEdit,
  onConfirm
}: BatchPreviewTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th>File</th>
            <th>Tên</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Address</th>
            <th>Confidence</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className={row.status === 'error' ? 'bg-red-50' : ''}>
              <td>{row.fileName}</td>
              <td>
                <EditableCell
                  value={row.extractedData.full_name}
                  onChange={(val) => onEdit(index, 'full_name', val)}
                  hasWarning={!row.extractedData.full_name}
                />
              </td>
              <td>
                <EditableCell
                  value={row.extractedData.email}
                  onChange={(val) => onEdit(index, 'email', val)}
                  hasWarning={!row.extractedData.email}
                />
              </td>
              <td>
                <EditableCell
                  value={row.extractedData.phone}
                  onChange={(val) => onEdit(index, 'phone', val)}
                  hasWarning={!row.extractedData.phone}
                />
              </td>
              <td>
                <EditableCell
                  value={row.extractedData.address}
                  onChange={(val) => onEdit(index, 'address', val)}
                  hasWarning={!row.extractedData.address}
                />
              </td>
              <td>
                <Badge variant={row.confidence > 0.8 ? 'success' : 'warning'}>
                  {(row.confidence * 100).toFixed(0)}%
                </Badge>
              </td>
              <td>
                {row.status === 'valid' && <CheckCircle className="text-green-500" />}
                {row.status === 'warning' && <AlertTriangle className="text-yellow-500" />}
                {row.status === 'error' && <XCircle className="text-red-500" />}
              </td>
              <td>
                <Button size="sm" onClick={() => onEdit(index)}>
                  Sửa
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex justify-between">
        <div className="text-sm text-gray-600">
          ✅ {rows.filter(r => r.status === 'valid').length} hợp lệ |
          ⚠️ {rows.filter(r => r.status === 'warning').length} cảnh báo |
          ❌ {rows.filter(r => r.status === 'error').length} lỗi
        </div>
        <Button onClick={onConfirm}>
          Lưu tất cả ({rows.filter(r => r.status !== 'error').length} CVs)
        </Button>
      </div>
    </div>
  );
}
```

**Benefits:**
- ✅ User can review ALL extractions before saving
- ✅ Quick edit inline (like Excel)
- ✅ Visual indicators for errors/warnings
- ✅ Bulk save only valid rows

**Effort:** Medium (3-4 hours)

---

### **Phase 3: Advanced Batch Features** ⭐⭐⭐

**1. Parallel Processing (Speed up)**

Current: Sequential (File 1 → File 2 → File 3)
Proposed: Parallel (3 files at once)

```typescript
// File: src/services/batchCVProcessor.ts
export class BatchCVProcessor {
  static async processBatch(
    files: File[],
    options: {
      concurrency: number; // e.g., 3 parallel
      onProgress: (completed: number, total: number) => void;
    }
  ): Promise<BatchResult[]> {
    const results: BatchResult[] = [];

    // Process in chunks of N files
    for (let i = 0; i < files.length; i += options.concurrency) {
      const chunk = files.slice(i, i + options.concurrency);

      // Process chunk in parallel
      const chunkResults = await Promise.allSettled(
        chunk.map(file => this.processSingleCV(file))
      );

      results.push(...chunkResults);
      options.onProgress(i + chunk.length, files.length);
    }

    return results;
  }

  private static async processSingleCV(file: File): Promise<BatchResult> {
    // Extract → Validate → Map
    const extractor = getAIPromptExtractor();
    const text = await extractTextFromPDF(file);
    const extracted = await extractor.extractFromCV(text);

    return {
      fileName: file.name,
      data: extracted,
      confidence: calculateConfidence(extracted),
      warnings: validateData(extracted),
    };
  }
}
```

**Benefits:**
- 🚀 3x faster (3 files at once instead of 1)
- ⏱️ 30 CVs: 90 mins → 30 mins

**Trade-offs:**
- ⚠️ Higher API cost (3x concurrent requests)
- ⚠️ May hit rate limits

**2. Smart Retry with Fallback**

```typescript
// Retry logic with exponential backoff
async function extractWithRetry(
  cvText: string,
  maxRetries: number = 2
): Promise<ExtractionResult> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Try AI extraction
      const result = await aiPromptExtractor.extractFromCV(cvText);

      // Validate result
      if (result.confidence > 0.7) {
        return result;
      }

      console.warn(`⚠️ Low confidence (${result.confidence}), retrying...`);

    } catch (error) {
      lastError = error;
      console.error(`❌ Attempt ${attempt + 1} failed:`, error);

      // Exponential backoff
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
  }

  // All AI attempts failed → Fallback to regex
  console.warn('🔄 AI failed, falling back to regex extraction');
  return vietnameseCVExtractor.extractFromCV(cvText);
}
```

**3. Export Batch Results**

```typescript
// Export to CSV for review
function exportBatchResults(results: BatchResult[]): void {
  const csvData = results.map(r => ({
    'File Name': r.fileName,
    'Full Name': r.data.full_name,
    'Email': r.data.email,
    'Phone': r.data.phone,
    'Address': r.data.address,
    'Confidence': (r.confidence * 100).toFixed(0) + '%',
    'Warnings': r.warnings.join('; '),
  }));

  const csv = Papa.unparse(csvData);
  downloadCSV(csv, `batch_import_${Date.now()}.csv`);
}
```

**Benefits:**
- ✅ Review results in Excel
- ✅ Share with HR team
- ✅ Audit trail

---

## 📊 **COMPARISON: Before vs After**

| Feature | Before (Current) | After (Proposed) |
|---------|------------------|------------------|
| **Multiple file upload** | ✅ Yes | ✅ Yes |
| **Sequential processing** | ✅ Yes | ⚡ Parallel (3x faster) |
| **Progress tracking** | ✅ Yes | ✅ Enhanced |
| **Preview before save** | ❌ No (batch) | ✅ Yes (Batch Preview Table) |
| **Edit extracted data** | ❌ No (batch) | ✅ Yes (inline editing) |
| **Error handling** | ⚠️ Basic | ✅ Retry + Fallback |
| **Phone extraction** | ❌ Missing | ✅ Fixed (FuzzyValidator) |
| **Address extraction** | ❌ Missing | ✅ Fixed (improved prompts) |
| **Export results** | ❌ No | ✅ CSV export |
| **Accuracy** | ~70% | ~95% (with preview + edit) |

---

## 🚀 **IMPLEMENTATION ROADMAP**

### **Week 1: Fix Extraction Accuracy** (MUST DO)

**Day 1-2:**
- ✅ Add debug logging to aiPromptBasedExtractor
- ✅ Test with CHAU_VAN_LEN_AC.pdf
- ✅ Fix phone & address prompts
- ✅ Enhance FuzzyValidator for Vietnamese addresses

**Day 3:**
- ✅ Test with 10 sample CVs
- ✅ Measure accuracy improvement
- ✅ Deploy to production

**Success Criteria:**
- Phone extraction: 90%+ accuracy
- Address extraction: 85%+ accuracy

---

### **Week 2: Batch Preview Table** (HIGH VALUE)

**Day 1-2:**
- ✅ Create BatchPreviewTable component
- ✅ Add EditableCell component
- ✅ Integrate with ImportCandidatesDialog

**Day 3:**
- ✅ Add bulk save logic
- ✅ Add validation before save
- ✅ Test with 20 CVs

**Success Criteria:**
- User can edit all fields inline
- Bulk save works correctly
- No data loss

---

### **Week 3: Advanced Features** (NICE TO HAVE)

**Day 1:**
- ✅ Implement parallel processing
- ✅ Add concurrency control

**Day 2:**
- ✅ Add retry logic with fallback
- ✅ Add CSV export

**Day 3:**
- ✅ Performance testing
- ✅ Load testing (100 CVs)

**Success Criteria:**
- 3x speed improvement
- 95%+ accuracy
- Handles 100+ CVs without issues

---

## 🎯 **IMMEDIATE NEXT STEPS**

### **Option A: Quick Fix (30 mins)** ⭐ RECOMMENDED

**Goal:** Fix phone & address extraction for CHAU_VAN_LEN_AC.pdf

**Steps:**
1. Add debug logging to [aiPromptBasedExtractor.ts:223](../src/services/aiPromptBasedExtractor.ts#L223)
2. Test extraction with file
3. Check if AI returns data but validation fails
4. Fix prompts or FuzzyValidator

**Code:**
```typescript
// Add after line 300 in aiPromptBasedExtractor.ts
console.log('🤖 AI Response Debug:', {
  full_name: { value: jsonData.full_name, validated: validatedResult.full_name?.validated },
  email: { value: jsonData.email, validated: validatedResult.email?.validated },
  phone: { value: jsonData.phone, validated: validatedResult.phone?.validated },
  address: { value: jsonData.address, validated: validatedResult.address?.validated },
});

// Check FuzzyValidator corrections
const phoneCorrection = FuzzyValidator.validatePhone(jsonData.phone, cvText);
console.log('📞 Phone Fuzzy:', {
  ai: jsonData.phone,
  corrected: phoneCorrection.correctedValue,
  matched: phoneCorrection.matched
});
```

---

### **Option B: Full Solution (3 weeks)**

**Goal:** Complete batch import with preview + parallel processing

**Requires:**
- New component: BatchPreviewTable
- New service: BatchCVProcessor
- Migration: Add batch import settings
- Testing: 100+ CVs

**ROI:** High (save HR team 10+ hours/month)

---

## 📝 **DECISION MATRIX**

| Option | Effort | Impact | Time | Recommended |
|--------|--------|--------|------|-------------|
| **Option A: Quick Fix** | Low | High | 30 mins | ✅ DO NOW |
| **Option B: Batch Preview** | Medium | Very High | 1 week | ⭐ DO NEXT |
| **Option C: Parallel Processing** | Medium | Medium | 3 days | ⏸️ LATER |
| **Option D: CSV Export** | Low | Low | 2 hours | ⏸️ OPTIONAL |

---

## ✅ **RECOMMENDED ACTION**

**Bạn nên chọn:** Option A (Quick Fix) → Option B (Batch Preview)

**Lý do:**
1. Option A fixes immediate problem (missing phone/address)
2. Option B provides huge value (edit before save)
3. Combined: 95%+ accuracy, 10x better UX

**Timeline:**
- Today: Option A (30 mins)
- Next week: Option B (3 days)
- Result: Production-ready batch import

**Bạn đồng ý plan này không?**
