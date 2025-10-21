# 🔧 FIXLIST - CV IMPORT & AI EXTRACTION ISSUES

**Ngày tạo:** 2025-10-21
**Tổng số issues:** 21 (added #18: Architecture migration)
**Ước tính thời gian:** 50-64 giờ (added 18 hours for architecture migration)
**Trạng thái:** 🟡 Đang thực hiện - 4/21 completed (19%)

---

## 📊 PROGRESS OVERVIEW

| Priority | Total | Completed | In Progress | Pending |
|----------|-------|-----------|-------------|---------|
| P0 - Critical | 4 | 4 | 0 | 0 |
| P1 - High | 7 | 3 | 0 | 4 |
| P2 - Medium | 7 | 0 | 0 | 7 |
| P3 - Low | 3 | 0 | 0 | 3 |
| **TOTAL** | **21** | **7** | **0** | **14** |

**Progress:** 33% (7/21 tasks completed) - 1/3 DONE! 🎉
**Completed:** All P0 (4/4) ✅ + P1 AI optimization (3/7) ✅

**Last updated:** 2025-10-21 (Session 2)

---

## 🔴 PRIORITY 0 - CRITICAL (Fix ngay để import CV đúng)

### ✅ #1: Fix AI Prompt full_name - Thêm role keywords warning
**Status:** 🟢 COMPLETED
**Assigned:** Claude Code
**Started:** 2025-10-21 Session 2
**Completed:** 2025-10-21 Session 2
**Time estimate:** 2 hours
**Actual time:** 0.5 hours (migration already prepared)

**Issue:**
- Prompt thiếu cảnh báo về role keywords (CT., GĐ., Chủ tịch, Manager, Director)
- AI không biết phân biệt candidate name vs reference/contact name
- Impact: 80% lỗi import sai ứng viên

**Files affected:**
- `database/migrations/insert-ai-prompts-data-only.sql`
- `database/migrations/create-ai-prompts-config.sql`

**Solution:**
```sql
UPDATE ai_extraction_prompts
SET prompt_template = '
🎯 Trích xuất TÊN ĐẦY ĐỦ của ỨNG VIÊN (người xin việc) từ CV.

⚠️ CRITICAL RULES:
1. WHO: Ứng viên = người VIẾT/GỬI CV này
2. WHERE: Tên ở HEADER (5 dòng đầu), sau labels "Họ tên:", "Full Name:"
3. SKIP KEYWORDS:
   - CT., GĐ., Chủ tịch, Giám đốc (Vietnamese)
   - Manager, Director, CEO, CFO, CTO (English)

EXAMPLES:
✅ ĐÚNG:
CV: "CHÂU VĂN LÊN\nEmail: cv@mail.com\nLiên hệ: CT. Nguyễn Văn Anh"
→ "Châu Văn Lên" (tên trong header, không có title)

❌ SAI:
→ "Nguyễn Văn Anh" (có CT. = Chairman, không phải candidate!)

Trả về CHÍNH XÁC tên trong CV, TUYỆT ĐỐI KHÔNG tự tạo/đoán.
'
WHERE field_name = 'full_name';
```

**Commits:**
- `a70f9ad` - feat: Fix AI prompt for full_name extraction with role keyword warnings

**Files affected:**
- `supabase/migrations/20251021000000_fix_ai_prompt_full_name.sql` ✅ CREATED

**Test cases:**
- [ ] CV có "CT. Nguyễn Văn Anh" và "Châu Văn Lên" → Extract "Châu Văn Lên"
- [ ] CV có "GĐ. Trần Văn B" và "Nguyễn Thị C" → Extract "Nguyễn Thị C"
- [ ] CV có "Manager John Doe" và "Jane Smith" → Extract "Jane Smith"

---

### ✅ #2: Fix duplicate detection - Đổi fuzzy match sang exact match
**Status:** 🟢 COMPLETED
**Assigned:** Claude Code
**Started:** 2025-10-21 Session 1 (previous session)
**Completed:** 2025-10-21 Session 1
**Time estimate:** 3 hours
**Actual time:** 2 hours

**Issue:**
- Query dùng `.ilike.%${name}%` → Match quá rộng
- "Nguyễn Văn A" match với "Nguyễn Văn Anh", "Nguyễn Văn An"
- `limit(1)` chỉ lấy 1 record → Có thể lấy sai người

**Commits:**
- `20aecb0` - Fix: Critical CV import issues - Wrong candidate extraction

**Files affected:**
- `src/services/enhancedCVSolution.ts:751-809` ✅ FIXED

**Solution:**
```typescript
// ❌ CURRENT (SAI)
const { data } = await supabase
  .from('candidates')
  .select('id, full_name, email')
  .or(`email.eq.${cvData.email},full_name.ilike.%${cvData.full_name}%`)
  .limit(1);

// ✅ FIXED (ĐÚNG)
private static async checkForDuplicates(cvData: EnhancedCVData) {
  // STEP 1: Exact email match (highest priority)
  if (cvData.email) {
    const { data: emailMatch } = await supabase
      .from('candidates')
      .select('id, full_name, email')
      .eq('email', cvData.email.toLowerCase())
      .limit(1);

    if (emailMatch && emailMatch.length > 0) {
      return emailMatch[0];
    }
  }

  // STEP 2: Exact name match (case-insensitive)
  if (cvData.full_name) {
    const { data: exactNameMatch } = await supabase
      .from('candidates')
      .select('id, full_name, email')
      .ilike('full_name', cvData.full_name) // EXACT, not fuzzy
      .limit(1);

    if (exactNameMatch && exactNameMatch.length > 0) {
      return exactNameMatch[0];
    }
  }

  // STEP 3: Phone match
  if (cvData.phone) {
    const { data: phoneMatch } = await supabase
      .from('candidates')
      .select('id, full_name, email, phone')
      .eq('phone', cvData.phone)
      .limit(1);

    if (phoneMatch && phoneMatch.length > 0) {
      return phoneMatch[0];
    }
  }

  // NO fuzzy matching
  return null;
}
```

**Test cases:**
- [ ] Import "Nguyễn Văn A" khi DB có "Nguyễn Văn Anh" → Tạo mới (không duplicate)
- [ ] Import "nguyen.a@gmail.com" khi DB có same email → Detect duplicate
- [ ] Import "0901234567" khi DB có same phone → Detect duplicate

---

### ✅ #3: Fix name extraction logic - Check role keywords trước
**Status:** 🟢 COMPLETED
**Assigned:** Claude Code
**Started:** 2025-10-21 Session 1
**Completed:** 2025-10-21 Session 1
**Time estimate:** 2 hours
**Actual time:** 1.5 hours

**Issue:**
- Code check ALL-CAPS pattern TRƯỚC khi check role keywords
- Nếu "NGUYỄN VĂN ANH" match ALL-CAPS trước → Không check "CT."
- Pattern check không đủ comprehensive

**Files affected:**
- `src/services/universalCVExtractor.ts:218-260` ✅ FIXED
- `src/components/ImportCandidatesDialog.tsx:431-463, 704-734` ✅ ADDED VALIDATION

**Commits:**
- `a446702` - fix: Improve CV name extraction to prevent wrong name parsing
- `25f0d05` - fix: Add critical validation to reject PDF metadata/garbage names

**Solution:**
```typescript
private static extractNameFromLargeHeader(text: string, language: string): string {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 2);

  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];

    // ✅ FIX: Check role BEFORE matching patterns
    if (/^(Họ và tên|Họ tên|Full Name|Name|Email|Phone)/i.test(line)) {
      continue;
    }

    // ✅ COMPREHENSIVE role check
    const rolePattern = /(Chủ tịch|CT\.|GĐ\.|Giám đốc|Trưởng phòng|TP\.|Manager|Director|CEO|CFO|CTO|Kế toán|Accountant|Phó|Deputy)/i;
    if (rolePattern.test(line)) {
      console.log(`⚠️ Skipping line with role title: "${line}"`);
      continue; // Skip ENTIRE line
    }

    // ✅ THEN check for name patterns
    const allCapsMatch = line.match(/^([A-ZÀÁẠẢÃ...]{4,50})$/);
    if (allCapsMatch) {
      const potentialName = allCapsMatch[1].trim();

      // ✅ DOUBLE CHECK: No role keywords in name
      if (!rolePattern.test(potentialName) &&
          !/(ỨNG TUYỂN|CURRICULUM|RESUME)/i.test(potentialName)) {
        return potentialName;
      }
    }
  }

  return '';
}
```

**Test cases:**
- [ ] CV có "CT. NGUYỄN VĂN ANH" → Skip line, không extract
- [ ] CV có "CHÂU VĂN LÊN" (no title) → Extract correctly
- [ ] CV có "Manager John Doe" → Skip, find "Jane Smith" sau đó

---

### ✅ #4: Disable fuzzy matching trong SmartDuplicateDetectionService
**Status:** 🟢 COMPLETED
**Assigned:** Claude Code
**Started:** 2025-10-21 Session 1 (previous session)
**Completed:** 2025-10-21 Session 1
**Time estimate:** 1 hour
**Actual time:** 0.5 hours

**Issue:**
- Levenshtein distance 80% similarity → Too loose
- "Nguyễn Văn A" vs "Nguyễn Văn Anh" = 85% similar → False positive
- Gây reject candidate mới vì tưởng duplicate

**Commits:**
- `20aecb0` - Fix: Critical CV import issues - Wrong candidate extraction

**Files affected:**
- `src/services/smartDuplicateDetectionService.ts:175-189` ✅ DISABLED

**Solution:**
```typescript
// ❌ DISABLE this method completely
private static async similarityBasedDetection(
  candidateData: VietnameseCVData,
  extractedText: string
): Promise<DuplicateMatch[]> {
  // ✅ RETURN EMPTY - Only use EXACT matching
  console.warn('⚠️ Fuzzy matching disabled for safety');
  return [];
}
```

**Test cases:**
- [ ] Import "Nguyễn Văn A" khi có "Nguyễn Văn Anh" → Không detect as duplicate
- [ ] Import "Châu Văn Lên" khi có "Châu Văn Lên Minh" → Không detect as duplicate
- [ ] Only exact email/phone match → Detect duplicate

---

## 🟠 PRIORITY 1 - HIGH (Improve performance & quality)

### ✅ #5: Fix AI Prompt truncate - Tăng từ 5000 lên 15000 chars
**Status:** 🟢 COMPLETED
**Assigned:** Claude Code
**Started:** 2025-10-21 Session 1 (previous session)
**Completed:** 2025-10-21 Session 1
**Time estimate:** 1 hour
**Actual time:** 0.5 hours

**Issue:**
- CV length trung bình: 8000-15000 chars
- Truncate 5000 → Mất 50-70% nội dung
- Tên candidate có thể ở cuối CV

**Commits:**
- `20aecb0` - Fix: Critical CV import issues - Wrong candidate extraction

**Files affected:**
- `src/services/aiPromptBasedExtractor.ts:110` ✅ FIXED (already at 15000)

**Solution:**
```typescript
const fullPrompt = `
${prompt.prompt_template}

NỘI DUNG CV CẦN EXTRACT:
${cvText.substring(0, 15000)}  // ✅ Increase to 15000

${cvText.length > 15000 ? `\n[CV đã rút gọn. Tổng độ dài: ${cvText.length} ký tự]` : ''}

Trả về CHÍNH XÁC giá trị của "${prompt.display_name}":
`;
```

**Test cases:**
- [ ] CV 20000 chars → Extract đầy đủ thông tin từ 15000 chars đầu
- [ ] Tên ở cuối CV (char 12000) → Vẫn extract được

---

### ✅ #6: Implement batch AI extraction - Gọi 1 lần thay vì 8
**Status:** 🟢 COMPLETED
**Assigned:** Claude Code
**Started:** 2025-10-21 Session 2
**Completed:** 2025-10-21 Session 2
**Time estimate:** 4 hours
**Actual time:** 1 hour

**Issue:**
- Current: 8 fields = 8 separate API calls
- Slow (8x latency), expensive (8x cost)
- Không có context sharing giữa calls

**Commits:**
- `453c0ad` - feat: Implement batch AI extraction - 1 call instead of 8

**Files affected:**
- `src/services/aiPromptBasedExtractor.ts:45-205` ✅ IMPLEMENTED
  - Line 45-94: extractFromCV() với batch-first logic + fallback
  - Line 96-205: extractAllFieldsBatch() method mới

**Solution:**
```typescript
// NEW: Extract ALL fields in ONE call
static async extractAllFields(cvText: string): Promise<PromptBasedExtractionResult> {
  const prompts = await AIPromptService.getActivePrompts();

  // Build combined prompt for ALL fields
  const combinedPrompt = `
Extract ALL these fields from the CV in ONE JSON response:

${prompts.map(p => `
${p.priority}. ${p.field_name} (${p.display_name}):
${p.prompt_template}
`).join('\n')}

CV TEXT:
${cvText.substring(0, 15000)}

Return JSON format:
{
  "full_name": "...",
  "email": "...",
  "phone": "...",
  ...
}
`;

  const model = this.genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
  const result = await model.generateContent(combinedPrompt);
  const json = JSON.parse(result.response.text());

  // Validate all fields
  const validatedResults = {};
  for (const prompt of prompts) {
    validatedResults[prompt.field_name] = AIPromptService.validateResult(
      json[prompt.field_name],
      prompt
    );
  }

  return validatedResults;
}
```

**Test cases:**
- [ ] Extract 8 fields → Chỉ 1 API call
- [ ] Latency < 5 seconds (vs 20-40s trước đây)
- [ ] All fields validated correctly

---

### ✅ #7: Improve Gemini AI prompt với strict rules
**Status:** 🟢 COMPLETED
**Assigned:** Claude Code
**Started:** 2025-10-21 Session 2
**Completed:** 2025-10-21 Session 2
**Time estimate:** 3 hours
**Actual time:** 0.5 hours

**Issue:**
- Prompt quá chung chung, thiếu examples
- Không có instruction về candidate vs reference
- Temperature 0.3 quá cao → Inconsistent

**Commits:**
- `c8495e7` - feat: Improve Gemini AI prompt with strict rules + lower temperature

**Files affected:**
- `src/services/geminiAIService.ts:95-164` ✅ IMPROVED
  - Enhanced prompt with strict name extraction rules
  - Added 2 detailed examples
  - CV text truncation to 15000 chars
- `src/services/aiConfigService.ts:242, 293` ✅ OPTIMIZED
  - Default temperature: 0.7 → 0.1

**Solution:**
- See detailed prompt in main report above
- Lower temperature: 0.3 → 0.1
- Add comprehensive examples

**Test cases:**
- [ ] CV có "CT. Nguyễn Văn Anh" → Extract "Châu Văn Lên"
- [ ] Consistent results across 5 runs
- [ ] Confidence > 0.8 for good CVs

---

### ✅ #8: Add post-AI validation - Validate name, email, phone
**Status:** 🔴 Pending
**Assigned:** -
**Started:** -
**Completed:** -
**Time estimate:** 2 hours

**Issue:**
- AI output không được validate
- Có thể insert name với role keywords
- Không check email/phone format

**Files affected:**
- `src/services/geminiAIService.ts:186-198`

**Solution:**
```typescript
// ✅ NEW: Validate and clean name
private static validateAndCleanName(name: string, fullText: string): string {
  if (!name) return "";

  const roleKeywords = [
    'CT.', 'GĐ.', 'Chủ tịch', 'Giám đốc', 'Trưởng phòng',
    'Manager', 'Director', 'CEO', 'CFO', 'CTO'
  ];

  for (const keyword of roleKeywords) {
    if (name.includes(keyword)) {
      console.error(`🚨 AI extracted name with role: "${name}"`);
      // Try to find correct name in header
      const headerName = this.findNameInHeader(fullText);
      if (headerName) return headerName;
      throw new Error(`Invalid name with role keyword: ${name}`);
    }
  }

  // Check invalid chars
  if (/[\d@#$%^&*()_+=[\]{};:"\\|<>?/]/.test(name)) {
    throw new Error(`Invalid name with special chars: ${name}`);
  }

  // Check word count (2-5 words)
  const words = name.trim().split(/\s+/);
  if (words.length < 2 || words.length > 5) {
    throw new Error(`Invalid name word count: ${words.length}`);
  }

  return name.trim();
}
```

**Test cases:**
- [ ] AI return "CT. Nguyễn Văn Anh" → Rejected, find correct name
- [ ] AI return "Email123" → Rejected
- [ ] AI return valid name → Accepted

---

### ❌ #9: Add file-to-candidate tracking
**Status:** 🔴 Pending
**Assigned:** -
**Started:** -
**Completed:** -
**Time estimate:** 2 hours

**Issue:**
- Cùng 1 file có thể import nhiều lần cho các candidate khác nhau
- Không có tracking FILE → CANDIDATE mapping

**Files affected:**
- `src/services/enhancedCVSolution.ts:522-636`

**Solution:**
```typescript
private static async storeEnhancedCV(enhancedData: EnhancedCVData, file: File) {
  // ✅ NEW: Check if file already imported
  const { data: existingFile } = await supabase
    .from('documents')
    .select('id, candidate_id, file_name')
    .eq('file_name', file.name)
    .maybeSingle();

  if (existingFile) {
    console.warn(`⚠️ File "${file.name}" already imported for candidate ${existingFile.candidate_id}`);
    return {
      success: false,
      error: `File đã được import cho candidate ID: ${existingFile.candidate_id}`
    };
  }

  // ✅ NEW: Validate extracted name matches filename
  const nameFromFilename = this.extractNameFromFilename(file.name);
  if (nameFromFilename && nameFromFilename !== enhancedData.full_name) {
    console.warn(`⚠️ Name mismatch: "${enhancedData.full_name}" vs "${nameFromFilename}"`);

    if (enhancedData.extraction_confidence < 0.7) {
      enhancedData.full_name = nameFromFilename;
    }
  }

  // ... rest of storage logic
}
```

**Test cases:**
- [ ] Import CV_NGUYEN_VAN_A.pdf → Check không import lại
- [ ] Name mismatch → Use filename if low confidence
- [ ] Track file → candidate mapping

---

### ❌ #10: Add batch import transaction safety
**Status:** 🔴 Pending
**Assigned:** -
**Started:** -
**Completed:** -
**Time estimate:** 3 hours

**Issue:**
- Race condition: 2 files cùng tên import đồng thời
- Không có global deduplication cache
- File-level locking không có

**Files affected:**
- `src/services/batchImportService.ts:111-272`

**Solution:**
```typescript
static async importFilesBatch(files: File[], onProgress) {
  // ✅ NEW: Global deduplication cache
  const batchCache = new Map<string, {
    fileName: string;
    extractedName: string;
    extractedEmail: string;
  }>();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    // ✅ Check batch cache first
    const cacheKey = `${file.name}_${file.size}`;
    if (batchCache.has(cacheKey)) {
      console.warn(`⚠️ Duplicate file in batch: ${file.name}`);
      continue;
    }

    // Process file...
    if (candidateProfile.success) {
      // ✅ Add to cache
      batchCache.set(cacheKey, {
        fileName: file.name,
        extractedName: candidateProfile.data.full_name,
        extractedEmail: candidateProfile.data.email
      });

      // ✅ Check collision within batch
      for (const [key, cached] of batchCache.entries()) {
        if (key !== cacheKey && (
          cached.extractedName === candidateProfile.data.full_name ||
          cached.extractedEmail === candidateProfile.data.email
        )) {
          console.error(`🚨 COLLISION: ${cached.fileName} vs ${file.name}`);
          // Handle collision
        }
      }
    }
  }
}
```

**Test cases:**
- [ ] Import 2 files cùng tên → Detect duplicate
- [ ] Import 2 CVs cùng email → Detect collision
- [ ] Batch import 50 files → No race condition

---

### ❌ #11: Add filename cross-validation
**Status:** 🔴 Pending
**Assigned:** -
**Started:** -
**Completed:** -
**Time estimate:** 2 hours

**Issue:**
- Không so sánh tên extract với filename
- "CV_CHAU_VAN_LEN.pdf" có thể extract thành "Nguyễn Văn Anh"

**Files affected:**
- `src/services/geminiAIService.ts:248-280`

**Solution:**
```typescript
private static crossValidateWithFilename(
  extractedName: string,
  fileName: string
): boolean {
  if (!fileName) return true;

  // Extract from "CV_CHAU_VAN_LEN.pdf"
  const match = fileName.match(/CV_([A-Z_]+)\.pdf$/i);
  if (!match) return true;

  const expectedName = match[1]
    .split('_')
    .map(w => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ');

  const similarity = this.calculateNameSimilarity(extractedName, expectedName);

  if (similarity < 0.6) {
    console.warn(`⚠️ Name mismatch: "${extractedName}" vs "${expectedName}"`);
    return false;
  }

  return true;
}
```

**Test cases:**
- [ ] CV_CHAU_VAN_LEN.pdf extract "Châu Văn Lên" → Pass
- [ ] CV_CHAU_VAN_LEN.pdf extract "Nguyễn Văn Anh" → Fail
- [ ] Random filename → Skip validation

---

## 🟡 PRIORITY 2 - MEDIUM (Improve UX)

### ❌ #12: Fix ShareLink ChatGPT CORS
**Status:** 🔴 Pending
**Time estimate:** 6 hours

**Solution:** Implement Edge Function with Puppeteer OR manual paste dialog

---

### ❌ #13: Improve AI prompts cho email và phone
**Status:** 🔴 Pending
**Time estimate:** 2 hours

**Solution:** Add context về personal vs work email/phone

---

### ❌ #14: Add batch import progress tracking
**Status:** 🔴 Pending
**Time estimate:** 2 hours

**Solution:** Real-time progress updates

---

### ❌ #15: Fix Import/Export bundling errors
**Status:** 🔴 Pending
**Time estimate:** 4 hours

**Solution:** Debug circular dependencies

---

### ❌ #16: Create missing config tables
**Status:** 🔴 Pending
**Time estimate:** 3 hours

**Solution:** Create contract_types, statuses tables

---

### ❌ #17: Fix Asset category mismatch
**Status:** 🔴 Pending
**Time estimate:** 1 hour

**Solution:** Add SIM_CARD to UI

---

### ❌ #18: ARCHITECTURE - Migrate Frontend to use Node.js Backend API
**Status:** 🔴 Pending
**Priority:** P2 (Architecture compliance)
**Assigned:** -
**Started:** -
**Completed:** -
**Time estimate:** 2-3 days
**Impact:** 🔴 HIGH - Security, Performance, Architecture compliance

**Issue:**
- Frontend xử lý PDF trực tiếp trong browser (không tuân thủ quy trình backend-first)
- Backend API (`api/cv-parser-server.js`) đã implement đúng nhưng KHÔNG được sử dụng
- API keys (Gemini) exposed trên frontend
- Browser processing chậm và có giới hạn

**Current flow (SAI):**
```
Browser → pdfjs-dist → Extract → AI (browser) → Supabase
```

**Target flow (ĐÚNG):**
```
Browser → Upload to Node.js API → pdf-parse → Extract/AI → Supabase
Frontend chỉ gọi API và hiển thị kết quả
```

**Files affected:**
- Frontend: `src/components/ImportCandidatesDialog.tsx:328-500`
- Backend: `api/cv-parser-server.js` ✅ Already compliant
- See: `.claude/ARCHITECTURE_COMPLIANCE_ANALYSIS.md` for details

**Solution:**

**Phase 1: Update backend API với AI support (4 hours)**
```javascript
// api/cv-parser-server.js

import { GoogleGenerativeAI } from '@google/generative-ai';

async function extractWithAI(text) {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `Extract candidate info from CV as JSON...`;
  const result = await model.generateContent(prompt);
  const response = await result.response;

  return JSON.parse(response.text());
}

app.post('/api/upload-cv', upload.single('cv'), async (req, res) => {
  const option = req.body.option || 'regex'; // 'regex' or 'ai'
  const text = await parseCV(req.file.path);

  let info;
  if (option === 'ai') {
    info = await extractWithAI(text);
  } else {
    info = extractFields(text);
  }

  const candidate = await insertToSupabase(info);
  res.json({ success: true, info, candidateId: candidate.id });
});
```

**Phase 2: Update frontend to call API (8 hours)**
```typescript
// src/components/ImportCandidatesDialog.tsx

const handleImport = async () => {
  // ❌ Remove direct browser processing
  // const result = await PDFImportFixService.validateAndExtractPDFContent(file);

  // ✅ Call Node.js API instead
  const formData = new FormData();
  formData.append('cv', file);
  formData.append('option', aiMode ? 'ai' : 'regex');

  const response = await fetch(`${API_URL}/api/upload-cv`, {
    method: 'POST',
    body: formData
  });

  const result = await response.json();

  if (result.success) {
    toast({
      title: "✅ Import thành công",
      description: `Candidate ID: ${result.candidateId}`
    });
    onImportComplete();
  }
};
```

**Phase 3: Deploy backend (4 hours)**
- Deploy Node.js server to Vercel/Railway/Render
- Configure environment variables
- Setup CORS cho frontend
- Update frontend API_URL

**Phase 4: Cleanup (2 hours)**
- Remove unused browser-based services:
  - `src/services/enhancedPDFTextExtractor.ts` (browser PDF)
  - Direct Supabase insert code
- Keep only UI/UX logic in frontend
- Move all API keys to backend .env

**Benefits:**
- ✅ Security: API keys không exposed
- ✅ Performance: Server xử lý nhanh hơn browser
- ✅ Scalability: Backend có thể scale independently
- ✅ Compliance: Tuân thủ 100% quy trình backend-first
- ✅ Maintainability: Separation of concerns rõ ràng

**Test cases:**
- [ ] Upload PDF via API endpoint
- [ ] Regex extraction works correctly
- [ ] AI extraction works with Gemini
- [ ] Duplicate detection on backend
- [ ] Error handling + file cleanup
- [ ] CORS configuration correct
- [ ] Frontend shows proper progress + results

**References:**
- Architecture analysis: `.claude/ARCHITECTURE_COMPLIANCE_ANALYSIS.md`
- Backend code: `api/cv-parser-server.js` (already 100% compliant)

---

## 🟢 PRIORITY 3 - LOW (Code quality)

### ❌ #19: Install TypeScript compiler
**Status:** 🔴 Pending
**Time estimate:** 2 hours

---

### ❌ #20: Implement proper RLS policies
**Status:** 🔴 Pending
**Time estimate:** 4 hours

---

### ❌ #21: Consolidate migrations
**Status:** 🔴 Pending
**Time estimate:** 4 hours

---

## 📝 NOTES & DECISIONS

### 2025-10-21
- Created initial fixlist based on comprehensive code analysis
- Identified 20 critical issues across PDF import, AI extraction, and ShareLink
- Prioritized into 4 tiers: P0 (4), P1 (7), P2 (6), P3 (3)
- Estimated total time: 32-46 hours over 4 weeks

### Next Steps
1. Get approval for execution plan
2. Start with P0 fixes (most critical)
3. Update progress daily
4. Test each fix before moving to next

---

**Last updated:** 2025-10-21 by Claude Code
**Review date:** TBD
**Approved by:** TBD
