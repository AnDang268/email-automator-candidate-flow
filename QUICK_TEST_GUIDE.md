# ⚡ Quick Test Guide - Field Mapping

**Status:** ✅ Migration Applied - Ready to Test

---

## ✅ **STEP 1: VERIFIED**

**Database columns added:**
```
✅ candidates.date_of_birth (date)
✅ candidate_profiles.education_level (text)
✅ candidate_profiles.major (text)
✅ candidate_profiles.portfolio_url (text)
✅ candidate_profiles.notes (text)
```

---

## 🧪 **STEP 2: TEST NOW**

### **2.1 Start Dev Server**
```bash
cd "d:\AN\DEV\HR DEV\email-automator-candidate-flow"
npm run dev
```

**Expected output:**
```
✅ VITE ready in XXXms
✅ Local: http://localhost:5173
```

---

### **2.2 Open Browser & Console**

1. Open: `http://localhost:5173`
2. Press **F12** to open DevTools Console
3. Navigate to page có ImportCandidatesDialog

---

### **2.3 Check Initialization Logs**

**When you open the import dialog, check console for:**

```javascript
✅ Expected logs:
🔍 Checking AI availability (one-time check)...
🔄 Initializing DynamicFieldMapper...
✅ DynamicFieldMapper initialized successfully
```

**If you see error:**
```javascript
❌ If you see:
⚠️ DynamicFieldMapper initialization failed

→ Run this SQL:
UPDATE ai_mapping_config
SET enabled = true
WHERE config_name = 'default_cv_import_mapping';
```

---

### **2.4 Upload Sample CV**

**Steps:**
1. Click "Chọn File" button
2. Select **1 sample CV** (PDF format)
3. ✅ **Enable "AI Mode" toggle** (important!)
4. Click "Import"

---

### **2.5 Watch Console Logs**

**Expected logs during import:**

```javascript
// Phase 1: Extract text
📄 Processing PDF file...
🔍 Extracting text from PDF...

// Phase 2: AI extraction (if AI mode enabled)
🤖 Using AI extraction...
✅ Enhanced data extraction complete: {...}

// Phase 3: DynamicFieldMapper (NEW!)
🔄 Using DynamicFieldMapper for field mapping...
✅ DynamicFieldMapper results: {
  mappedFields: 18,        // ← Should be 15-20
  missingFields: 2,        // ← Should be < 5
  confidence: 0.87,        // ← Should be > 0.75
  warnings: 1              // ← OK if few warnings
}

// Phase 4: Save to database
💾 Saving candidate data...
✅ Import completed successfully
```

---

### **2.6 Check Import Success**

**UI should show:**
```
✅ Enhanced extraction thành công
Đã trích xuất: [Candidate Name] - [Email]
```

**If import failed, check console for:**
- ❌ PDF extraction errors
- ❌ AI extraction errors
- ❌ DynamicFieldMapper errors
- ❌ Database save errors

---

## 📊 **STEP 3: VERIFY DATABASE**

### **3.1 Check Mapped Data**

**Run this in Supabase SQL Editor:**

```sql
-- Get latest imported candidate
SELECT
  -- Candidates table
  c.full_name,
  c.email,
  c.phone,
  c.date_of_birth,         -- ✅ NEW: Should have value or NULL
  c.address,
  c.gender,
  c.linkedin_url,          -- ✅ FIXED: Should be in candidates table

  -- Candidate_profiles table
  p.experience_years,      -- ✅ MAPPED: from years_of_experience
  p.education_level,       -- ✅ NEW: Should have value or NULL
  p.major,                 -- ✅ NEW: Should have value or NULL
  p.current_position,
  p.current_company,
  p.skills,
  p.certs,                 -- ✅ MAPPED: from certifications (JSONB)
  p.language_skills,       -- ✅ MAPPED: from languages (JSONB)
  p.work_history,          -- ✅ MAPPED: from work_experience_json (JSONB)
  p.salary_expectation_low,  -- ✅ SPLIT: from expected_salary
  p.salary_expectation_high, -- ✅ SPLIT: from expected_salary
  p.availability_date,
  p.portfolio_url,         -- ✅ NEW: Should have value or NULL
  p.notes,                 -- ✅ NEW: Should have value or NULL
  p.career_objectives,

  c.created_at

FROM candidates c
LEFT JOIN candidate_profiles p ON p.candidate_id = c.id
ORDER BY c.created_at DESC
LIMIT 1;
```

---

### **3.2 Verify Specific Mappings**

**Check these critical mappings:**

#### **Mapping 1: years_of_experience → experience_years**
```sql
SELECT
  full_name,
  experience_years  -- ✅ Should have numeric value
FROM candidates c
JOIN candidate_profiles p ON p.candidate_id = c.id
ORDER BY c.created_at DESC LIMIT 1;
```
**Expected:** Number like 5, 10, 15 (not NULL if CV has experience info)

---

#### **Mapping 2: certifications → certs (JSONB)**
```sql
SELECT
  full_name,
  certs  -- ✅ Should be JSONB array like ["ACCA", "CPA"]
FROM candidates c
JOIN candidate_profiles p ON p.candidate_id = c.id
ORDER BY c.created_at DESC LIMIT 1;
```
**Expected:** `["cert1", "cert2"]` or `NULL`

---

#### **Mapping 3: expected_salary → split**
```sql
SELECT
  full_name,
  salary_expectation_low,   -- ✅ Should be 80% of high
  salary_expectation_high   -- ✅ Should be full value
FROM candidates c
JOIN candidate_profiles p ON p.candidate_id = c.id
ORDER BY c.created_at DESC LIMIT 1;
```
**Expected:**
- If CV says "30 triệu" → low: 24000000, high: 30000000
- Or both NULL if no salary info

---

#### **Mapping 4: linkedin_url in candidates table**
```sql
SELECT
  full_name,
  linkedin_url  -- ✅ Should be in candidates table, NOT candidate_profiles
FROM candidates
ORDER BY created_at DESC LIMIT 1;
```
**Expected:** URL or NULL

---

## 📈 **STEP 4: CHECK STATISTICS**

```sql
-- Check ai_mapping_config statistics updated
SELECT
  config_name,
  total_mappings,           -- ✅ Should increase by 1
  successful_mappings,      -- ✅ Should increase by 1 if success
  failed_mappings,          -- Should stay same if success
  ROUND((successful_mappings::float / NULLIF(total_mappings, 0) * 100)::numeric, 2) as success_rate,
  ROUND(avg_confidence_score::numeric, 4) as avg_confidence,
  last_used_at              -- ✅ Should be recent timestamp
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping';
```

**Expected:**
- `total_mappings` = 1 (or more)
- `successful_mappings` = 1 (or more)
- `success_rate` ≈ 100% (if all successful)
- `avg_confidence` > 0.75
- `last_used_at` = recent (within last few minutes)

---

## ✅ **SUCCESS CRITERIA**

### **Import Success:**
- ✅ Console shows: "DynamicFieldMapper initialized"
- ✅ Console shows: "DynamicFieldMapper results: {...}"
- ✅ Console shows: "mappedFields: 15-20"
- ✅ Console shows: "confidence: > 0.75"
- ✅ UI shows: "Enhanced extraction thành công"

### **Database Verification:**
- ✅ Candidate record created
- ✅ `date_of_birth` column accessible (value or NULL)
- ✅ `experience_years` has value (not `years_of_experience`)
- ✅ `certs` is JSONB (not `certifications`)
- ✅ `language_skills` is JSONB (not `languages`)
- ✅ `work_history` is JSONB (not `work_experience_json`)
- ✅ `salary_expectation_low` and `_high` both present
- ✅ `linkedin_url` in candidates table (not profiles)
- ✅ `education_level`, `major`, `portfolio_url`, `notes` accessible

### **Statistics:**
- ✅ `total_mappings` increased
- ✅ `successful_mappings` increased
- ✅ `last_used_at` updated

---

## ❌ **TROUBLESHOOTING**

### **Issue 1: "DynamicFieldMapper initialization failed"**

**Solution:**
```sql
-- Enable config
UPDATE ai_mapping_config
SET enabled = true
WHERE config_name = 'default_cv_import_mapping';
```

---

### **Issue 2: "mappedFields: 0" or very low**

**Debug:**
1. Check console for: "Mapping context: {...}"
2. Check if `extractedData` has values
3. Check if field names match

**Solution:**
```typescript
// Check in browser console:
console.log('Extracted data:', enhancedData);
```

---

### **Issue 3: Data not in database**

**Check:**
```sql
-- Check if import actually happened
SELECT COUNT(*) FROM candidates
WHERE created_at > NOW() - INTERVAL '10 minutes';
```

**If 0 rows:**
- Import failed silently
- Check browser console for errors
- Check Supabase logs

---

### **Issue 4: Statistics not updated**

**Solution:**
```sql
-- Test stats function manually
SELECT update_ai_mapping_stats(
  'default_cv_import_mapping',
  true,     -- success
  0.85,     -- confidence
  3000      -- processing time ms
);

-- Verify
SELECT total_mappings, successful_mappings
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping';
```

---

## 🎯 **QUICK CHECKLIST**

- [ ] Dev server started
- [ ] Browser opened with console (F12)
- [ ] Import dialog opened
- [ ] Logs show "DynamicFieldMapper initialized"
- [ ] Uploaded 1 sample CV
- [ ] AI Mode toggle enabled
- [ ] Import clicked
- [ ] Logs show "DynamicFieldMapper results"
- [ ] Logs show mappedFields > 15
- [ ] UI shows success message
- [ ] Database query shows new candidate
- [ ] New columns have data or NULL (no errors)
- [ ] Statistics table updated

---

## 📞 **NEXT STEPS**

### **After 1 successful import:**
1. ✅ **Test with 5-10 more CVs**
   - Different formats
   - Different quality levels
   - Vietnamese and English

2. ✅ **Track metrics:**
   - Success rate > 90%?
   - Avg mapped fields > 16/20?
   - Avg confidence > 0.80?

3. ✅ **Tune if needed:**
   - Add extraction hints for missing fields
   - Relax validation rules if too strict
   - Update field mappings

---

**Status:** ⏳ READY TO TEST

**Time Estimate:** 10-15 minutes for first test

**Go ahead and test now!** 🚀
