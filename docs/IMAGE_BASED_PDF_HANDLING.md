# Image-Based PDF Handling Guide

**Created:** 2025-10-26
**Purpose:** Giải quyết lỗi "Could not extract text from PDF" với file ảnh scan

---

## ❌ CURRENT PROBLEM

### File: `TRAN_LAM_MINH_QUYEN.pdf`

**Error:**
```
Could not extract text from PDF: Could not extract readable text from PDF using any method.
The PDF may be corrupted, encrypted, or contain only images.
Please try converting to a text-based PDF or use OCR processing.
```

**Root Cause:**
- File PDF là **ảnh scan** (không phải text-based)
- Hệ thống đã có OCR (Tesseract.js) nhưng **đang FAIL**

---

## 🔍 EXTRACTION FLOW (Current)

```
ImportCandidatesDialog.tsx
  ↓
ClientSidePDFParser.processEnhancedPDFFile()
  ↓
EnhancedPDFTextExtractor.extractCleanText()
  ↓ (Try 7 methods)
1️⃣ extractViaUnpdf() → FAIL (no text in image PDF)
2️⃣ extractViaTextObjects() → FAIL
3️⃣ extractViaContentStreams() → FAIL
4️⃣ extractViaStringLiterals() → FAIL
5️⃣ extractViaUnicodeMapping() → FAIL
6️⃣ extractViaFallbackPattern() → FAIL
  ↓
❌ Throw Error: "Could not extract readable text"
  ↓
⚠️ OCR NEVER GETS CALLED!
```

**Problem:** OCR only runs IF text extraction returns < 100 chars (line 68 clientSidePDFParser.ts:68).
BUT: Code throws error BEFORE reaching OCR step!

---

## ✅ SOLUTION 1: Fix Exception Handling

### File: `src/services/enhancedPDFTextExtractor.ts`

**Current Code (line 94-96):**
```typescript
if (!bestResult) {
  console.error("❌ All extraction methods failed to produce valid text");
  throw new Error("Could not extract readable text from PDF...");
}
```

**Fix: Return EMPTY result instead of throwing**
```typescript
if (!bestResult) {
  console.error("❌ All extraction methods failed, returning empty result for OCR fallback");
  return {
    text: "",
    confidence: 0,
    method: 'no-text-found',
    metadata: {
      totalCharacters: 0,
      vietnameseCharacters: 0,
      cleanedCharacters: 0,
      extractionMethods: ['all-methods-failed']
    }
  };
}
```

**Rationale:**
- Don't throw → Let OCR handle it
- Return empty text → Triggers `isImageBasedPDF()` check
- OCR can process the original PDF file

---

## ✅ SOLUTION 2: Force OCR for Specific File Types

### File: `src/services/clientSidePDFParser.ts`

**Add file name detection (line 65):**
```typescript
// Step 3: Check if this is an image-based PDF
const isImageBased =
  OCRService.isImageBasedPDF(extractedText) ||
  extractedText.length < ocrThreshold.minCharacters * 2 ||
  file.name.toLowerCase().includes('scan') || // NEW
  file.name.toLowerCase().includes('image'); // NEW
```

**Benefit:** Automatically trigger OCR for files with "scan" or "image" in filename.

---

## ✅ SOLUTION 3: Improve OCR Error Handling

### Current Problem: If OCR fails, error is NOT user-friendly

### File: `src/services/ocrService.ts` (line 200+)

**Add better error messages:**
```typescript
} catch (error) {
  console.error('❌ OCR processing failed:', error);

  // Provide actionable error message
  const errorMsg = error instanceof Error ? error.message : String(error);

  if (errorMsg.includes('Worker')) {
    throw new Error('OCR initialization failed. Please refresh the page and try again.');
  } else if (errorMsg.includes('tessdata')) {
    throw new Error('OCR language data not loaded. Please check your internet connection.');
  } else if (errorMsg.includes('canvas')) {
    throw new Error('PDF to image conversion failed. The PDF may be corrupted.');
  } else {
    throw new Error(`OCR failed: ${errorMsg}. Try uploading a text-based PDF instead.`);
  }
}
```

---

## 📋 IMPLEMENTATION STEPS

### Step 1: Quick Fix (5 mins) - Return empty instead of throw

1. Edit [enhancedPDFTextExtractor.ts:94-96](../src/services/enhancedPDFTextExtractor.ts#L94)
2. Replace `throw new Error()` with return empty result
3. Test with `TRAN_LAM_MINH_QUYEN.pdf`

### Step 2: Add Filename Detection (2 mins)

1. Edit [clientSidePDFParser.ts:65](../src/services/clientSidePDFParser.ts#L65)
2. Add filename checks for 'scan', 'image'
3. Test with renamed file: `SCAN_TRAN_LAM_MINH_QUYEN.pdf`

### Step 3: Improve OCR Error Messages (5 mins)

1. Edit [ocrService.ts:200](../src/services/ocrService.ts#L200)
2. Add specific error handling
3. Test OCR failure scenarios

---

## 🧪 TESTING PLAN

### Test Case 1: Image-based PDF (TRAN_LAM_MINH_QUYEN.pdf)

**Steps:**
1. Apply Fix #1 (return empty instead of throw)
2. Upload `TRAN_LAM_MINH_QUYEN.pdf`
3. **Expected:** OCR triggers, extracts text

**Success Criteria:**
- Console shows: "🖼️ Image-based PDF detected, attempting OCR..."
- Console shows: "✅ OCR successful: XXX characters extracted"
- Import completes with candidate data

### Test Case 2: Text-based PDF (CHAU_VAN_LEN_AC.pdf)

**Steps:**
1. Apply Fix #1
2. Upload `CHAU_VAN_LEN_AC.pdf`
3. **Expected:** Normal text extraction, NO OCR

**Success Criteria:**
- Console shows: "✅ Method 1 produced good quality text"
- NO OCR triggered
- Import completes faster

### Test Case 3: Corrupted PDF

**Steps:**
1. Apply Fix #1 + Fix #3
2. Upload corrupted PDF
3. **Expected:** Clear error message

**Success Criteria:**
- User sees: "OCR failed: [specific reason]. Try uploading a text-based PDF instead."
- NO generic "Could not extract" error

---

## 🚀 IMMEDIATE ACTION

**Bạn muốn tôi:**

### Option A: Fix ngay (10 mins) ⭐ RECOMMENDED

1. Áp dụng Fix #1 (return empty result)
2. Test với `TRAN_LAM_MINH_QUYEN.pdf`
3. Verify OCR works

### Option B: Full solution (30 mins)

1. Fix #1 + Fix #2 + Fix #3
2. Test với 3 file types
3. Document kết quả

**Bạn chọn Option nào?**

---

## 📝 ALTERNATIVE: Manual Workaround (If OCR fails)

### Cách 1: Convert PDF to text-based

**Tools:**
- Adobe Acrobat: Export as → Text (Plain)
- Google Drive: Upload PDF → Open with Google Docs → Download as PDF
- Online converter: [ilovepdf.com/pdf-to-word](https://www.ilovepdf.com/pdf-to-word)

### Cách 2: Use Google Drive OCR

1. Upload `TRAN_LAM_MINH_QUYEN.pdf` to Google Drive
2. Right-click → Open with → Google Docs
3. Google Docs auto-OCR the content
4. File → Download → PDF
5. Import the new PDF (text-based)

### Cách 3: Skip import, enter manually

1. Click "Manual Entry" in import dialog
2. Copy data from PDF viewer
3. Paste into form

---

## 🔧 DEBUG COMMANDS

### Check if file is image-based:

```typescript
// In browser console during import
const file = document.querySelector('input[type="file"]').files[0];
const arrayBuffer = await file.arrayBuffer();
const uint8Array = new Uint8Array(arrayBuffer);
const decoder = new TextDecoder('utf-8');
const text = decoder.decode(uint8Array);
console.log('PDF content length:', text.length);
console.log('Contains "stream":', text.includes('stream'));
console.log('Contains "Image":', text.includes('Image'));
console.log('Contains "XObject":', text.includes('XObject'));
```

If output shows:
- `Contains "Image": true` → Image-based PDF
- `Contains "XObject": true` → Image-based PDF
- Text length < 50KB but file size > 500KB → Image-based

---

## 📊 EXPECTED RESULTS

| File Type | Method Used | Time | Accuracy |
|-----------|-------------|------|----------|
| **Text-based (CHAU_VAN_LEN_AC.pdf)** | unpdf/pdf-parse | 1-2s | 95%+ |
| **Image-based (TRAN_LAM_MINH_QUYEN.pdf)** | Tesseract OCR | 10-30s | 80-90% |
| **Hybrid (Mix)** | unpdf → OCR fallback | 5-15s | 85-95% |
| **Corrupted** | Error message | 1s | N/A |

---

## ✅ SUCCESS CHECKLIST

After applying fixes, verify:

- [ ] `CHAU_VAN_LEN_AC.pdf` imports successfully (text-based)
- [ ] `TRAN_LAM_MINH_QUYEN.pdf` imports successfully (image-based, OCR)
- [ ] Console shows correct extraction method used
- [ ] OCR only triggers for image-based PDFs
- [ ] Error messages are user-friendly
- [ ] Import time reasonable (< 30s for OCR)
- [ ] Extracted data accuracy > 80%
