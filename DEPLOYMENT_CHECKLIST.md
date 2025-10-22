# 🚀 Deployment Checklist - Field Mapping Fixes

**Date:** 2025-10-22
**Status:** ⏳ PENDING DEPLOYMENT

---

## 📋 PRE-DEPLOYMENT CHECKLIST

### ✅ **Phase 1: Code Changes (COMPLETED)**

- [x] Created `DynamicFieldMapper` service (580 lines)
- [x] Updated `ImportCandidatesDialog` to use mapper
- [x] Added field name mapping (5 mismatches)
- [x] Added field aliases (bidirectional)
- [x] Special handling for `expected_salary` split
- [x] Auto-fix for `linkedin_url` table assignment
- [x] TypeScript compilation: NO ERRORS
- [x] Created validation script
- [x] Created documentation

**Files Modified/Created:**
- ✅ `src/services/dynamicFieldMapper.ts` (NEW)
- ✅ `src/components/ImportCandidatesDialog.tsx` (MODIFIED)
- ✅ `scripts/validate-field-mapping.ts` (NEW)
- ✅ `docs/DYNAMIC_FIELD_MAPPING_GUIDE.md` (NEW)
- ✅ `FIELD_MAPPING_IMPROVEMENT.md` (NEW)
- ✅ `MAPPING_VALIDATION_FIXES.md` (NEW)

---

## ⏳ **Phase 2: Database Migration (PENDING)**

### **Migration 1: Fix AI Mapping Fields** ⏳

**File:** `supabase/migrations/20251022000000_fix_ai_mapping_fields.sql`

**Status:** ⏳ NOT APPLIED YET

**Changes:**
```sql
-- Add to candidates
ALTER TABLE candidates ADD COLUMN date_of_birth DATE;

-- Add to candidate_profiles
ALTER TABLE candidate_profiles ADD COLUMN education_level TEXT;
ALTER TABLE candidate_profiles ADD COLUMN major TEXT;
ALTER TABLE candidate_profiles ADD COLUMN portfolio_url TEXT;
ALTER TABLE candidate_profiles ADD COLUMN notes TEXT;

-- Indexes + Constraints + Permissions
```

**Actions Required:**

#### **Option A: Supabase CLI (Recommended)**
```bash
cd "d:\AN\DEV\HR DEV\email-automator-candidate-flow"

# Check current migrations
supabase db status

# Apply new migration
supabase db push

# Verify
supabase db status
```

#### **Option B: Supabase Dashboard**
```bash
# 1. Copy SQL content from:
#    supabase/migrations/20251022000000_fix_ai_mapping_fields.sql

# 2. Go to: https://supabase.com/dashboard/project/YOUR_PROJECT/editor

# 3. Paste SQL into SQL Editor

# 4. Click "Run" button

# 5. Check "Messages" for success/error
```

#### **Verification SQL:**
```sql
-- Check all 5 columns added
SELECT
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name IN ('candidates', 'candidate_profiles')
  AND column_name IN (
    'date_of_birth',
    'education_level',
    'major',
    'portfolio_url',
    'notes'
  )
ORDER BY table_name, column_name;
```

**Expected Output:**
```
table_name         | column_name      | data_type         | is_nullable
-------------------+------------------+------------------+-------------
candidates         | date_of_birth    | date             | YES
candidate_profiles | education_level  | text             | YES
candidate_profiles | major            | text             | YES
candidate_profiles | notes            | text             | YES
candidate_profiles | portfolio_url    | text             | YES
```

---

### **Migration 2: CV Import Email Templates** ✅

**File:** `supabase/migrations/20241022000000_add_cv_import_email_templates.sql`

**Status:** ✅ ALREADY APPLIED (từ 2024-10-22)

**Content:** 3 email templates:
1. `TEMPLATE_CV_IMPORT_FAILED` - Import failure notification
2. `TEMPLATE_CV_QUALITY_IMPROVEMENT` - Quality improvement suggestions
3. `TEMPLATE_CV_IMPORT_SUCCESS` - Success with extracted data

**Verification:**
```sql
SELECT
  template_name,
  template_code,
  is_active,
  created_at
FROM email_templates
WHERE template_code IN (
  'TEMPLATE_CV_IMPORT_FAILED',
  'TEMPLATE_CV_QUALITY_IMPROVEMENT',
  'TEMPLATE_CV_IMPORT_SUCCESS'
)
ORDER BY template_code;
```

**Expected:** 3 rows returned

---

## 🧪 **Phase 3: Testing (PENDING)**

### **Test 1: Verify Migration Applied** ⏳

```sql
-- Run this in Supabase SQL Editor
SELECT
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name IN ('candidates', 'candidate_profiles')
  AND column_name IN ('date_of_birth', 'education_level', 'major', 'portfolio_url', 'notes')
ORDER BY table_name, column_name;
```

**Expected:** 5 rows

**If not found:**
- ❌ Migration not applied
- 🔧 Action: Apply migration using Option A or B above

---

### **Test 2: Start Dev Server** ⏳

```bash
cd "d:\AN\DEV\HR DEV\email-automator-candidate-flow"
npm run dev
```

**Check console for:**
```
✅ No TypeScript errors
✅ No build errors
✅ Server started at http://localhost:5173
```

---

### **Test 3: Initialize DynamicFieldMapper** ⏳

**Steps:**
1. Open browser: `http://localhost:5173`
2. Open DevTools Console (F12)
3. Navigate to page with ImportCandidatesDialog
4. Open the import dialog

**Expected Console Logs:**
```
🔍 Checking AI availability (one-time check)...
🔄 Initializing DynamicFieldMapper...
✅ DynamicFieldMapper initialized successfully
```

**If see error:**
```
⚠️ DynamicFieldMapper initialization failed
```

**Debug:**
```sql
-- Check ai_mapping_config exists
SELECT config_name, enabled FROM ai_mapping_config WHERE enabled = true;

-- If empty, enable default config
UPDATE ai_mapping_config SET enabled = true WHERE config_name = 'default_cv_import_mapping';
```

---

### **Test 4: Import Sample CV** ⏳

**Test Data:**
- Use 2-3 real CV files (PDF format)
- Mix of Vietnamese and English
- Different quality levels

**Steps:**
1. Click "Chọn File" in ImportCandidatesDialog
2. Select 1 CV file
3. Enable "AI Mode" toggle
4. Click "Import"
5. Watch console logs

**Expected Console Logs:**
```
🔄 Using DynamicFieldMapper for field mapping...
✅ DynamicFieldMapper results: {
  mappedFields: 18,
  missingFields: 2,
  confidence: 0.87,
  warnings: 1
}
📊 Mapping context: {...}
✅ Enhanced data extraction complete: {...}
```

**Check for:**
- ✅ No errors
- ✅ mappedFields > 15 (out of 20)
- ✅ confidence > 0.75
- ✅ Data saved to database

---

### **Test 5: Verify Database Data** ⏳

```sql
-- Get latest imported candidate
SELECT
  -- Candidates table
  c.id,
  c.full_name,
  c.email,
  c.phone,
  c.date_of_birth,         -- ✅ NEW COLUMN
  c.address,
  c.gender,
  c.linkedin_url,
  c.source,

  -- Candidate_profiles table
  p.experience_years,      -- ✅ MAPPED from years_of_experience
  p.education_level,       -- ✅ NEW COLUMN
  p.major,                 -- ✅ NEW COLUMN
  p.current_position,
  p.current_company,
  p.skills,
  p.certs,                 -- ✅ MAPPED from certifications
  p.language_skills,       -- ✅ MAPPED from languages
  p.work_history,          -- ✅ MAPPED from work_experience_json
  p.salary_expectation_low,  -- ✅ SPLIT from expected_salary
  p.salary_expectation_high, -- ✅ SPLIT from expected_salary
  p.availability_date,
  p.portfolio_url,         -- ✅ NEW COLUMN
  p.notes,                 -- ✅ NEW COLUMN
  p.career_objectives,
  p.cv_summary,

  -- Metadata
  c.created_at,
  c.updated_at

FROM candidates c
LEFT JOIN candidate_profiles p ON p.candidate_id = c.id
ORDER BY c.created_at DESC
LIMIT 1;
```

**Verification:**
- ✅ `date_of_birth` has value or NULL (not error)
- ✅ `experience_years` has value (mapped correctly)
- ✅ `education_level` has value or NULL
- ✅ `major` has value or NULL
- ✅ `certs` is JSONB array
- ✅ `language_skills` is JSONB object
- ✅ `work_history` is JSONB array
- ✅ `salary_expectation_low` and `salary_expectation_high` both set
- ✅ `portfolio_url` has value or NULL
- ✅ `notes` has value or NULL
- ✅ `linkedin_url` in `candidates` table (not in `candidate_profiles`)

---

### **Test 6: Check Statistics Updated** ⏳

```sql
-- Check ai_mapping_config statistics
SELECT
  config_name,
  enabled,
  total_mappings,
  successful_mappings,
  failed_mappings,
  ROUND((successful_mappings::float / NULLIF(total_mappings, 0) * 100)::numeric, 2) as success_rate_pct,
  ROUND(avg_confidence_score::numeric, 4) as avg_confidence,
  last_used_at,
  updated_at
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping';
```

**Expected:**
- ✅ `total_mappings` increased by 1
- ✅ `successful_mappings` increased by 1 (if import succeeded)
- ✅ `last_used_at` is recent timestamp
- ✅ `avg_confidence_score` > 0.75

---

### **Test 7: Test Multiple CVs** ⏳

**Import 5-10 CVs and track:**

| CV # | File Name | Mapped Fields | Missing Fields | Confidence | Success |
|------|-----------|---------------|----------------|------------|---------|
| 1    | cv1.pdf   | 18/20         | 2              | 0.87       | ✅      |
| 2    | cv2.pdf   | 16/20         | 4              | 0.79       | ✅      |
| 3    | cv3.pdf   | 19/20         | 1              | 0.92       | ✅      |
| 4    | cv4.pdf   | 15/20         | 5              | 0.73       | ✅      |
| 5    | cv5.pdf   | 17/20         | 3              | 0.83       | ✅      |

**Target Metrics:**
- ✅ Success rate: ≥ 90%
- ✅ Avg mapped fields: ≥ 16/20
- ✅ Avg confidence: ≥ 0.80

---

## 📊 **Phase 4: Monitoring (ONGOING)**

### **Monitor Statistics Daily**

```sql
-- Daily stats query
SELECT
  DATE(last_used_at) as date,
  COUNT(*) as imports,
  ROUND(AVG((successful_mappings::float / NULLIF(total_mappings, 0) * 100))::numeric, 2) as avg_success_rate,
  ROUND(AVG(avg_confidence_score)::numeric, 4) as avg_confidence
FROM ai_mapping_config
WHERE config_name = 'default_cv_import_mapping'
  AND last_used_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(last_used_at)
ORDER BY date DESC;
```

---

## 🔧 **Phase 5: Tuning (IF NEEDED)**

### **If success rate < 90%:**

#### **Check which fields are missing:**
```sql
-- Analyze missing fields from logs
-- (Need to add logging in DynamicFieldMapper)
```

#### **Add more extraction hints:**
```sql
-- Example: Add more hints for 'phone'
UPDATE ai_mapping_config
SET field_mappings = jsonb_set(
  field_mappings,
  '{candidates,phone,extraction_hints}',
  '["phone", "telephone", "điện thoại", "số điện thoại", "mobile", "di động", "liên hệ", "hotline", "cell", "contact number"]'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

#### **Relax validation rules:**
```sql
-- Example: Relax phone validation
UPDATE ai_mapping_config
SET validation_rules = jsonb_set(
  validation_rules,
  '{phone}',
  '{"pattern": "^[0-9+\\-\\s()]{8,20}$", "required": false}'::jsonb
)
WHERE config_name = 'default_cv_import_mapping';
```

---

## ✅ **DEPLOYMENT SUMMARY**

### **What's Ready:**
1. ✅ Code changes (all committed)
2. ✅ TypeScript compilation passes
3. ✅ Documentation complete
4. ✅ Migration file created

### **What Needs Action:**
1. ⏳ **Apply database migration** (5 minutes)
2. ⏳ **Test with 1 sample CV** (10 minutes)
3. ⏳ **Verify data in database** (5 minutes)
4. ⏳ **Test with 5-10 CVs** (30 minutes)
5. ⏳ **Monitor statistics** (ongoing)

### **Total Estimated Time:**
- **Critical Path:** 20-30 minutes
- **Full Testing:** 1-2 hours
- **Monitoring:** Ongoing

---

## 🚨 **ROLLBACK PLAN (IF NEEDED)**

### **If migration causes issues:**

```sql
-- Rollback: Drop added columns
ALTER TABLE candidates DROP COLUMN IF EXISTS date_of_birth;
ALTER TABLE candidate_profiles DROP COLUMN IF EXISTS education_level;
ALTER TABLE candidate_profiles DROP COLUMN IF EXISTS major;
ALTER TABLE candidate_profiles DROP COLUMN IF EXISTS portfolio_url;
ALTER TABLE candidate_profiles DROP COLUMN IF EXISTS notes;
```

### **If code causes issues:**

```bash
# Revert git commits
git log --oneline  # Find commit hash
git revert <commit_hash>

# Or restore specific files
git checkout HEAD~1 src/services/dynamicFieldMapper.ts
git checkout HEAD~1 src/components/ImportCandidatesDialog.tsx
```

---

## 📞 **SUPPORT**

**Issues?**
1. Check console logs in browser (F12)
2. Check database logs in Supabase Dashboard
3. Review validation script output
4. Check documentation: `docs/DYNAMIC_FIELD_MAPPING_GUIDE.md`

**Contact:**
- Review `MAPPING_VALIDATION_FIXES.md` for detailed fixes
- Review `FIELD_MAPPING_IMPROVEMENT.md` for implementation details

---

**Status:** ⏳ READY FOR DEPLOYMENT

**Next Action:** Apply database migration using Option A or B above
