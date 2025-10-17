# 🤖 AI Field Mapping Architecture

## 📋 Overview

Kiến trúc **2-phase hybrid extraction** để đảm bảo dữ liệu CV chính xác 100%:

1. **Phase 1: Raw Data Storage** - Lưu toàn bộ text thô từ PDF
2. **Phase 2: AI Smart Mapping** - Dùng AI để map fields với confidence scores

---

## 🎯 Problem Statement

### Current Issues:
- ❌ Regex extraction không chính xác với nhiều format CV
- ❌ Mất dấu tiếng Việt trong quá trình clean text
- ❌ Lấy nhầm email từ work history thay vì personal info
- ❌ Fallback names không professional ("Candidate 123456")
- ❌ Không có cách nào re-map data sau khi import

### Solution:
✅ **Lưu raw text → Map sau bằng AI → Always có backup để re-map**

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      PDF Upload                              │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│  Phase 1: Raw Extraction (PDF.js / OCR)                     │
│  ✅ Extract ALL text (no processing)                        │
│  ✅ Preserve original formatting                            │
│  ✅ Store metadata (method, confidence, pages, chars)       │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│  💾 Store in Database (candidate_raw_documents)             │
│  • raw_text (full content)                                  │
│  • extraction_metadata (method, stats)                      │
│  • raw_pdf_url (original file)                              │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│  Phase 2: Field Mapping (AI or Regex)                       │
│                                                              │
│  ┌────────────────┐      ┌────────────────┐               │
│  │  AI Mapping    │      │  Regex Mapping │               │
│  │  (Preferred)   │      │  (Fallback)    │               │
│  │                │      │                │               │
│  │  • GPT-4       │      │  • Pattern     │               │
│  │  • Claude      │      │  • Rules-based │               │
│  │  • Gemini      │      │  • Fast        │               │
│  │  • High acc    │      │  • Free        │               │
│  └────────┬───────┘      └────────┬───────┘               │
│           │                       │                        │
│           └───────────┬───────────┘                        │
│                       │                                    │
│                       ▼                                    │
│           ┌───────────────────────┐                       │
│           │  Hybrid Validation    │                       │
│           │  (Best of both)       │                       │
│           └───────────┬───────────┘                       │
│                       │                                    │
└───────────────────────┼────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  📊 Mapped Fields with Confidence Scores                    │
│  {                                                           │
│    "full_name": {"value": "Châu Văn Lên", "confidence": 0.95}│
│    "email": {"value": "chauvanlen@gmail.com", "conf": 0.90}│
│    "phone": {"value": "0912345678", "confidence": 0.85}    │
│    ...                                                       │
│  }                                                           │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  💾 Update Database                                         │
│  • candidates (basic info)                                  │
│  • candidate_profiles (extended info)                       │
│  • candidate_raw_documents (mapped_fields + confidence)     │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Database Schema

### New Table: `candidate_raw_documents`

```sql
CREATE TABLE candidate_raw_documents (
    id UUID PRIMARY KEY,
    candidate_id UUID REFERENCES candidates(id),
    
    -- Raw data (100% original)
    raw_text TEXT NOT NULL,              -- Full PDF text
    raw_pdf_url TEXT,                    -- Original file URL
    
    -- Extraction metadata
    extraction_metadata JSONB,
    -- {
    --   "method": "PDF.js Library",
    --   "confidence": 1.0,
    --   "extraction_date": "2025-01-15T10:30:00Z",
    --   "vietnamese_chars": 4145,
    --   "total_chars": 24751,
    --   "pages": 9
    -- }
    
    -- Mapped fields with confidence
    mapped_fields JSONB,
    -- {
    --   "full_name": {"value": "Châu Văn Lên", "confidence": 0.95, "source": "ai"},
    --   "email": {"value": "chauvanlen@gmail.com", "confidence": 0.90, "source": "ai"},
    --   "phone": {"value": "0912345678", "confidence": 0.85, "source": "regex"},
    --   "skills": {"value": "Excel, PowerPoint, Accounting", "confidence": 0.75, "source": "ai"},
    --   ...
    -- }
    
    -- Mapping info
    mapping_method VARCHAR(20),          -- 'ai', 'regex', 'hybrid', 'manual'
    mapping_timestamp TIMESTAMPTZ,
    ai_provider_used VARCHAR(50),        -- 'openai-gpt4', 'claude-3', etc.
    
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);
```

### Benefits:
1. ✅ **Never lose original data** - Always có raw text để re-map
2. ✅ **Confidence tracking** - Biết field nào accurate, field nào cần review
3. ✅ **Audit trail** - Biết data được map bằng AI hay regex
4. ✅ **Re-mapping capability** - Có thể re-map tất cả candidates sau này
5. ✅ **Full-text search** - Search trong nội dung CV (skills, experience, etc.)

---

## 🤖 AI Mapping Service

### Service: `AIFieldMappingService`

#### Methods:

##### 1. `mapFieldsFromRawText(rawDocument)`
Main entry point - tự động chọn AI hoặc regex

```typescript
const mapped = await AIFieldMappingService.mapFieldsFromRawText({
  raw_text: "...",
  filename: "CV_ChauVanLen.pdf",
  extraction_method: "PDF.js",
  confidence: 1.0
});

// Returns:
// {
//   full_name: "Châu Văn Lên",
//   email: "chauvanlen@gmail.com",
//   phone: "0912345678",
//   confidence_scores: {
//     full_name: 0.95,
//     email: 0.90,
//     phone: 0.85
//   },
//   mapping_method: "ai",
//   timestamp: "2025-01-15T10:30:00Z"
// }
```

##### 2. `aiSmartMapping(rawDocument)`
AI-powered extraction using GPT-4/Claude/Gemini

**Features:**
- 🧠 Context-aware extraction
- 🎯 Prioritizes personal info over work history
- 📊 Confidence scores for each field
- 🌍 Multilingual support (Vietnamese + English)
- 💡 Smart validation

**AI Prompt Structure:**
```
You are a professional CV parser. Extract:
- full_name (confidence 0-1)
- email (confidence 0-1, personal email NOT work history)
- phone (confidence 0-1, Vietnamese format)
- skills (confidence 0-1)
- experience (confidence 0-1)
...

Rules:
1. Prioritize personal info section
2. Preserve Vietnamese diacritics
3. Format phone to 0XXXXXXXXX
4. Return null if not found

CV Text: [raw_text]
```

##### 3. `regexFallbackMapping(rawDocument)`
Pattern-based extraction when AI not available

**Uses:**
- Existing `VietnameseCVExtractor`
- Regex patterns
- Fast & free
- Good for simple CVs

##### 4. `hybridMapping(rawDocument)`
Combines AI + Regex for best accuracy

**Logic:**
```typescript
1. Run AI mapping → Get AI results with confidence
2. Run Regex mapping → Get Regex results with confidence
3. For each field:
   if (aiConfidence > regexConfidence) use AI result
   else use Regex result
4. Return merged result with highest confidence for each field
```

---

## 🔄 Import Flow (Updated)

### Current Flow (Has Issues):
```
PDF → Extract Text → Parse Fields → Save to DB
     ❌ If parsing fails, data is lost
     ❌ Can't re-parse later
     ❌ No confidence tracking
```

### New Flow (With Raw Storage):
```
PDF → Extract Raw Text → Save Raw Text → Map Fields → Save Mapped Data
      ✅ Raw text preserved    ✅ Can re-map   ✅ Confidence scores
                                    anytime
```

### Implementation:

```typescript
// Step 1: Extract raw text
const extraction = await PDFImportFixService.validateAndExtractPDFContent(file, false);

// Step 2: Store raw document
const rawDocResult = await RawDocumentService.storeRawDocument({
  candidate_id: newCandidate.id,
  raw_text: extraction.sanitizedText,
  raw_pdf_url: uploadedFileUrl,
  extraction_metadata: {
    method: extraction.method,
    confidence: extraction.confidence,
    extraction_date: new Date().toISOString(),
    total_chars: extraction.sanitizedText.length,
    pages: extraction.pages
  }
});

// Step 3: Map fields with AI
const mapped = await AIFieldMappingService.mapFieldsFromRawText({
  raw_text: extraction.sanitizedText,
  filename: file.name,
  extraction_method: extraction.method,
  confidence: extraction.confidence
});

// Step 4: Update database with mapped data
await CandidateService.updateCandidate(newCandidate.id, {
  full_name: mapped.full_name,
  email: mapped.email,
  phone: mapped.phone,
  // ... other fields
});

// Step 5: Store mapped fields with confidence
await RawDocumentService.updateMappedFields(
  newCandidate.id,
  mapped.confidence_scores,
  mapped.mapping_method,
  mapped.ai_provider_used
);
```

---

## 🎯 Field Mapping Details

### Fields Extracted:

#### **Basic Info (candidates table)**
| Field | Type | Required | Confidence Threshold |
|-------|------|----------|---------------------|
| `full_name` | string | ✅ | 0.7 |
| `email` | string | ✅ | 0.8 |
| `phone` | string | ❌ | 0.6 |
| `address` | string | ❌ | 0.5 |
| `linkedin_url` | string | ❌ | 0.7 |
| `gender` | enum | ❌ | 0.6 |

#### **Extended Profile (candidate_profiles table)**
| Field | Type | Required | Confidence Threshold |
|-------|------|----------|---------------------|
| `birthday` | date | ❌ | 0.7 |
| `nationality` | string | ❌ | 0.6 |
| `marital_status` | enum | ❌ | 0.5 |
| `skills` | text | ❌ | 0.6 |
| `experience` | text | ❌ | 0.6 |
| `education` | text | ❌ | 0.6 |
| `career_objectives` | text | ❌ | 0.5 |
| `experience_years` | number | ❌ | 0.7 |
| `salary_expectation_low` | number | ❌ | 0.6 |
| `salary_expectation_high` | number | ❌ | 0.6 |
| `preferred_location` | string | ❌ | 0.5 |
| `job_type` | enum | ❌ | 0.5 |

### Confidence Score Interpretation:
- **0.9 - 1.0:** Excellent - High confidence, very likely correct
- **0.7 - 0.9:** Good - Likely correct, minor review recommended
- **0.5 - 0.7:** Fair - Needs review, may have errors
- **0.3 - 0.5:** Poor - Likely incorrect, definitely needs review
- **0.0 - 0.3:** Very Poor - Failed to extract or high uncertainty

---

## 🔄 Re-Mapping Workflow

### Use Cases:
1. **Improve AI model** - Retrain and re-map all candidates
2. **Fix extraction bugs** - Re-map after fixing extraction logic
3. **Manual corrections** - Admin manually edits mapped data
4. **Batch updates** - Re-map multiple candidates at once

### API:

```typescript
// Re-map single candidate
const result = await AIFieldMappingService.mapFieldsFromRawText(rawDoc);

// Re-map multiple candidates (batch)
const results = await AIFieldMappingService.remapExistingCandidates([
  'candidate-id-1',
  'candidate-id-2',
  'candidate-id-3'
]);

// Re-map ALL candidates (admin only)
const results = await AIFieldMappingService.remapExistingCandidates();
```

---

## 🔍 Search by Content

### Feature: Full-Text Search in CV Content

Search for candidates by keywords in their CV content:

```typescript
const results = await RawDocumentService.searchByContent("Python React TypeScript");

// Returns:
// [
//   {
//     candidate_id: "...",
//     candidate_name: "Nguyễn Văn A",
//     candidate_email: "nguyenvana@gmail.com",
//     match_rank: 0.85,
//     text_snippet: "...experienced in Python, React, and TypeScript..."
//   }
// ]
```

**Use Cases:**
- Find candidates with specific skills
- Search for candidates from specific companies
- Find candidates with certain education background
- Search by project experience

---

## 📊 Confidence Score Dashboard (Future)

### Admin UI to review low-confidence fields:

```
┌─────────────────────────────────────────────────────┐
│  Candidates Needing Review (Confidence < 0.7)       │
├─────────────────────────────────────────────────────┤
│  Name: Châu Văn Lên                      [Review]   │
│  • Email: chauvanlen@gmail.com ✅ (0.90)           │
│  • Phone: 0912345678           ⚠️ (0.65) ← Review  │
│  • Address: HCM                ❌ (0.40) ← Review  │
│                                                      │
│  Name: Nguyễn Văn A                      [Review]   │
│  • Email: nguyenvana@gmail.com ✅ (0.95)           │
│  • Phone: Not found            ❌ (0.00) ← Review  │
│  • Skills: Excel, Word         ⚠️ (0.60) ← Review  │
└─────────────────────────────────────────────────────┘
```

---

## 🚀 Implementation Plan

### Phase 1: Database Setup ✅
- [x] Create `candidate_raw_documents` table
- [x] Add RLS policies
- [x] Create helper functions
- [x] Add indexes for performance

### Phase 2: Service Layer ✅
- [x] Create `RawDocumentService`
- [x] Create `AIFieldMappingService`
- [x] Integrate with existing extraction flow

### Phase 3: Import Flow Update (TODO)
- [ ] Update `ImportCandidatesDialog` to store raw text
- [ ] Add AI mapping step
- [ ] Store confidence scores
- [ ] Add error handling

### Phase 4: AI Integration (TODO)
- [ ] Integrate OpenAI API
- [ ] Integrate Claude API
- [ ] Integrate Gemini API
- [ ] Add provider selection

### Phase 5: Re-mapping Feature (TODO)
- [ ] Add batch re-mapping API
- [ ] Create admin UI for re-mapping
- [ ] Add confidence score dashboard
- [ ] Add manual editing UI

### Phase 6: Search Feature (TODO)
- [ ] Add full-text search UI
- [ ] Add search filters
- [ ] Add result highlighting

---

## 💰 Cost Estimation

### AI Provider Pricing:

| Provider | Model | Cost per 1K tokens | Est. cost per CV |
|----------|-------|-------------------|------------------|
| OpenAI | GPT-4 Turbo | $0.01 / $0.03 | ~$0.05 |
| OpenAI | GPT-3.5 Turbo | $0.0005 / $0.0015 | ~$0.003 |
| Anthropic | Claude 3 Opus | $0.015 / $0.075 | ~$0.07 |
| Anthropic | Claude 3 Sonnet | $0.003 / $0.015 | ~$0.015 |
| Google | Gemini Pro | $0.00025 / $0.0005 | ~$0.001 |

**Recommendation:**
- **Development:** Use Gemini Pro (cheapest)
- **Production:** Use GPT-4 Turbo or Claude 3 Sonnet (best accuracy)
- **Fallback:** Always have regex extraction as free fallback

---

## ✅ Benefits Summary

### Before (Current System):
❌ Regex-only extraction → Low accuracy  
❌ No confidence tracking  
❌ Can't re-map after import  
❌ Lost data if extraction fails  
❌ Vietnamese diacritics issues  
❌ Email extraction errors  

### After (AI Mapping System):
✅ AI + Regex hybrid → High accuracy  
✅ Confidence scores for all fields  
✅ Can re-map anytime  
✅ Raw text always preserved  
✅ Perfect Vietnamese support  
✅ Smart email prioritization  
✅ Full-text search capability  
✅ Admin dashboard for review  

---

## 🎓 Next Steps

1. **Run migration:**
   ```bash
   # Apply the new migration
   supabase db reset  # or push to production
   ```

2. **Test raw document storage:**
   ```typescript
   // Test storing raw text
   await RawDocumentService.storeRawDocument({...});
   ```

3. **Integrate AI provider:**
   ```typescript
   // Add OpenAI/Claude API key to env
   // Test AI mapping
   await AIFieldMappingService.mapFieldsFromRawText({...});
   ```

4. **Update import flow:**
   ```typescript
   // Update ImportCandidatesDialog.tsx
   // Store raw text → Map fields → Save with confidence
   ```

---

## 📚 Related Documentation

- [AI Multi-Provider System](./AI_MULTI_PROVIDER_SYSTEM.md)
- [Database Setup Guide](./DATABASE_SETUP_GUIDE.md)
- [Import Guide](./IMPORT_GUIDE.md)
- [Architecture Overview](./architecture/system-overview.md)
