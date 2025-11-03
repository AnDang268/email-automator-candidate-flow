# ⚡ Quick Test: CV Import với 33 Prompts

## 🎯 Mục tiêu
Test nhanh import CV với file **BÁCH TU VÂN - AC.pdf** để verify:
- ✅ 33 AI prompts hoạt động
- ✅ DynamicFieldMapper map đúng 33 fields
- ✅ Data insert vào candidates + candidate_profiles

---

## 📋 Các bước test

### Bước 1: Verify Prompts trong Database

```bash
cd d:\Document\SOURCE\email-automator-candidate-flow

# Option A: Dùng script TypeScript
npx tsx scripts/verify-ai-prompts.ts

# Option B: Query trực tiếp Supabase SQL Editor
```

**SQL Query (nếu dùng Option B):**
```sql
-- Count active prompts
SELECT COUNT(*) as total_active 
FROM ai_extraction_prompts 
WHERE is_active = true;

-- Expected: 33 (hoặc 32 nếu salary_expectation bị deactivate)

-- List all prompts
SELECT 
  field_name, 
  display_name, 
  field_type, 
  is_required, 
  priority
FROM ai_extraction_prompts
WHERE is_active = true
ORDER BY priority;
```

**Expected output:**
```
total_active: 33
```

**Nếu < 33:**
```bash
# Push migrations to Supabase
npx supabase db push

# Verify again
npx tsx scripts/verify-ai-prompts.ts
```

---

### Bước 2: Start Development Servers

```bash
# Terminal 1: Frontend (localhost:8080)
npm run dev

# Terminal 2: Backend email server (localhost:3001) - Optional
cd server
npm run dev
```

---

### Bước 3: Open Import Dialog

1. Navigate to: `http://localhost:8080`
2. Click "Candidates" menu
3. Click "Import" button (hoặc "Nhập CV")
4. Enable "AI Mode" toggle (**QUAN TRỌNG**)

---

### Bước 4: Upload CV Test File

**File:** `BÁCH TU VÂN - AC.pdf` (file bạn đã attach)

**Expected console logs (Chrome DevTools):**

```javascript
// 1. File upload
📄 File uploaded: BÁCH TU VÂN - AC.pdf (123 KB)

// 2. PDF text extraction
✅ Enhanced extraction data: {
  extractedText: "...",
  isImageBased: false
}

// 3. AI config check
🎯 Config decision: ✅ AI - User enabled AI mode

// 4. AI prompt-based extraction
🤖 Using CONFIG-DRIVEN AI mode with enhanced PDF extraction
🚀 Attempting BATCH AI extraction (1 call for all fields)...
✅ BATCH extraction successful!

// 5. AI extraction results
🤖 AI Extraction Results: {
  full_name: { field_name: "full_name", value: "Bách Tú Vân", validated: true },
  email: { field_name: "email", value: "...", validated: true },
  phone: { field_name: "phone", value: "...", validated: true },
  // ... 30 fields khác
}

// 6. Dynamic field mapping
🔄 Using DynamicFieldMapper for field mapping...
📊 Full mappedData.candidates: {
  full_name: "Bách Tú Vân",
  email: "...",
  phone: "...",
  address: "...",
  linkedin_url: "...",
  gender: "..."
}
📊 Full mappedData.candidate_profiles: {
  birthday: "...",
  marital_status: "...",
  nationality: "...",
  salary_expectation_low: ...,
  salary_expectation_high: ...,
  // ... 25 fields khác
}

// 7. Mapping summary
✅ DynamicFieldMapper results: {
  mappedFields: 30,
  missingFields: 3,
  confidence: 0.85
}

// 8. Database insert
✅ Import thành công: Đã nhập 1 ứng viên
```

---

### Bước 5: Verify Data trong Database

```sql
-- Check inserted candidate
SELECT 
  c.full_name,
  c.email,
  c.phone,
  c.gender,
  cp.birthday,
  cp.marital_status,
  cp.salary_expectation_low,
  cp.salary_expectation_high,
  cp.experience_years,
  cp.education_level,
  cp.ai_extracted_data -- Full AI response JSON
FROM candidates c
LEFT JOIN candidate_profiles cp ON c.id = cp.candidate_id
WHERE c.full_name LIKE '%Bách%'
ORDER BY c.created_at DESC
LIMIT 1;
```

**Expected:** 1 record với đầy đủ thông tin

---

## 🐛 Troubleshooting

### Problem 1: Lỗi 400 vẫn xuất hiện

**Giải pháp:**
```javascript
// 1. Check Network tab
// Filter: "email_login" hoặc "all_logins"

// 2. Nếu thấy request đến /api/email_login
// → Tìm source code
grep -r "email_login" src/

// 3. Comment hoặc xóa code đó
```

**Lưu ý:** Lỗi 400 **KHÔNG ẢNH HƯỞNG** import nếu console vẫn có logs:
- ✅ "AI Extraction Results"
- ✅ "DynamicFieldMapper results"
- ✅ "Import thành công"

---

### Problem 2: AI không extract được field nào

**Nguyên nhân:** AI prompts chưa load

**Fix:**
```typescript
// Check aiPromptBasedExtractor.ts initialize()
// Should log: "✅ Loaded 33 prompts from database"

// If not, check:
// 1. VITE_SUPABASE_URL in .env
// 2. VITE_SUPABASE_ANON_KEY in .env
// 3. Supabase RLS policies
```

---

### Problem 3: Email/Phone bị miss

**Giải pháp:** Regex fallback đã có sẵn

```typescript
// src/components/ImportCandidatesDialog.tsx
// Lines 500-600

// ✅ Regex fallback cho email
if (!candidateData.email && rawText) {
  const emailMatch = rawText.match(/[\w\.-]+@[\w\.-]+\.\w+/);
  if (emailMatch) {
    candidateData.email = emailMatch[0];
  }
}

// ✅ Regex fallback cho phone
if (!candidateData.phone && rawText) {
  const phoneMatch = rawText.match(/(?:\+84|0)[0-9]{9,10}/);
  if (phoneMatch) {
    candidateData.phone = phoneMatch[0];
  }
}
```

**Nếu vẫn miss**, check file CV có email/phone thật không.

---

### Problem 4: Mapping sai table

**Nguyên nhân:** Field alias mapping sai

**Fix:**
```typescript
// src/services/dynamicFieldMapper.ts
// Method: mapAIConfigFieldToDBColumn()

// ✅ Add custom mapping
const FIELD_MAPPING: Record<string, string> = {
  'years_of_experience': 'experience_years',
  'certifications': 'certs',
  'languages': 'language_skills',
  'work_experience_json': 'work_history',
  // Add more mappings here
};
```

---

## 📊 Expected Results Summary

### ✅ Console Logs
```
🤖 AI Extraction Results: {...}          // Step 4
📊 Full mappedData.candidates: {...}     // Step 6
📊 Full mappedData.candidate_profiles: {...} // Step 6
✅ DynamicFieldMapper results: {...}     // Step 7
✅ Import thành công: 1 ứng viên         // Step 8
```

### ✅ Database Records
```
candidates: 1 new record
candidate_profiles: 1 new record (linked to candidate)
```

### ✅ Extracted Fields
**candidates (6 fields):**
- ✅ full_name
- ✅ email
- ✅ phone
- ✅ address (optional)
- ✅ linkedin_url (optional)
- ✅ gender (optional)

**candidate_profiles (27 fields):**
- ✅ birthday
- ✅ marital_status
- ✅ nationality
- ✅ salary_expectation_low
- ✅ salary_expectation_high
- ✅ experience_years
- ✅ career_level
- ✅ education_level
- ✅ major
- ✅ current_position
- ✅ current_company
- ✅ preferred_location
- ✅ job_type
- ✅ preferred_industries
- ✅ availability_date
- ✅ cv_summary
- ✅ achievements
- ✅ portfolio_url
- ✅ language_skills (JSONB)
- ✅ technical_skills (JSONB)
- ✅ soft_skills (JSONB)
- ✅ certs (JSONB)
- ✅ education (text/JSONB)
- ✅ work_history (JSONB)
- ✅ professional_references (JSONB)
- ✅ skills (text)
- ✅ career_objectives (text)

**Total: 33 fields**

---

## 🎉 Success Criteria

✅ **Test PASS nếu:**
1. Console không có lỗi extraction
2. Toast hiện "Import thành công"
3. Database có 1 record mới
4. Ít nhất **20/33 fields** có data (60% confidence)

❌ **Test FAIL nếu:**
1. Toast hiện "Lỗi import"
2. Console có lỗi AI extraction
3. Database không có record mới

---

## 📞 Next Steps nếu FAIL

1. **Copy console logs** và gửi cho tôi
2. **Screenshot lỗi** (nếu có)
3. **Export candidate record** (nếu insert thành công nhưng thiếu fields)
4. **Check Supabase logs** (Dashboard → Logs → API)

---

**Last updated:** 2025-11-03
**Test file:** BÁCH TU VÂN - AC.pdf
**Migration status:** 33 prompts created
