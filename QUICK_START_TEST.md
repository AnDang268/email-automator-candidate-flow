# 🚀 Quick Start - Test CV Import ngay!

## ⚡ 3 bước để test trong 5 phút

### Bước 1: Chạy Migrations (1 phút)

**Option A: Double-click file `.bat` (EASIEST)**
```
📁 run-migrations.bat  ← Double-click file này
```

**Option B: PowerShell**
```powershell
.\scripts\run-migrations.ps1
```

**Option C: Command Line**
```bash
npx supabase login
npx supabase db push
```

**✅ Expected output:**
```
🚀 Starting Supabase migrations...
🔐 Checking Supabase login...
📤 Pushing migrations to database...
✅ Migrations completed!

Migrations applied:
- 20251103000010_create_ai_extraction_prompts_aligned_with_schema.sql
- 20251103000020_add_remaining_21_prompts.sql
- 20251103000030_improve_ai_prompts_for_complex_layout.sql
```

---

### Bước 2: Verify Migrations (30 giây)

**Mở Supabase Dashboard:**
1. Go to: https://supabase.com/dashboard
2. Select your project
3. Click "SQL Editor"
4. Run query:

```sql
-- Check total prompts
SELECT COUNT(*) as total_prompts
FROM ai_extraction_prompts;

-- Expected: 33
```

**Expected result:**
```
total_prompts
-------------
33
```

**Check chi tiết:**
```sql
SELECT
  field_name,
  display_name,
  priority,
  is_required,
  LEFT(prompt_template, 50) as prompt_preview
FROM ai_extraction_prompts
ORDER BY priority
LIMIT 10;
```

**Expected first 10 prompts:**
```
field_name          | display_name        | priority | is_required
--------------------|---------------------|----------|------------
full_name           | Tên đầy đủ          | 1        | true
email               | Email               | 2        | true
phone               | Số điện thoại       | 3        | true
address             | Địa chỉ             | 4        | false
gender              | Giới tính           | 5        | false
birthday            | Ngày sinh           | 6        | false
linkedin_url        | LinkedIn            | 7        | false
current_position    | Vị trí hiện tại     | 8        | false
career_objectives   | Mục tiêu nghề nghiệp| 9        | false
experience_years    | Số năm kinh nghiệm  | 10       | false
```

---

### Bước 3: Test Import CV (3 phút)

#### 3.1. Start Dev Server
```bash
npm run dev
```

Browser tự động mở: http://localhost:5173

#### 3.2. Upload CV

1. **Navigate:** Menu → Candidates → Import Candidates
2. **Enable AI Mode:** Toggle "AI Mode" ON ✅
3. **Upload File:**
   - Click "Choose File"
   - Select: `BẠCH TU VAN - AC.pdf`
   - Click "Import"

#### 3.3. Monitor Console (F12)

**Mở Console:**
- Press `F12`
- Click "Console" tab

**Expected logs (in order):**

```javascript
// 1. PDF Processing
🚀 STARTING PDF VALIDATION - FILE: BẠCH TU VAN - AC.pdf, SIZE: 363800 bytes
🔍 Enhanced PDF validation and extraction

// 2. Text Extraction
✅ Enhanced extraction completed: method: Unicode Mapping, confidence: 0.85

// 3. Layout Detection (NEW!)
🔍 Detecting multi-column layout...
🎨 Multi-column pattern detected: Skills before Work (distance: 350)
🔍 CV Layout detected: two_column (75% confidence)
📋 Indicators: Skills appear before Work, Contact info in middle of text

// 4. Text Reordering (NEW!)
📋 Applying multi-column reordering...
📝 Reordering multi-column text for better AI parsing...
✅ Reordering completed: 2840 → 2915 chars

// 5. AI Extraction
🤖 Using AI Prompt-Based Extractor (AI Mode enabled)
🚀 Attempting BATCH AI extraction (1 call for all fields)...
✅ BATCH extraction successful!

// 6. Fuzzy Validation (NEW!)
🔍 Validating extracted name: "Bạch Thị Tú Vân"
✅ Fuzzy validation passed for full_name (95% confidence)
✅ Fuzzy validation passed for email
✅ Fuzzy validation passed for phone

// 7. Database Insert
✅ Candidate created with ID: [uuid]
✅ Candidate profile created for: [uuid]
✅ Document created with ID: [uuid]
```

**⚠️ Watch for ERRORS (should NOT see):**

```javascript
❌ Name "CONTENT MARKETING" is not valid  // WRONG - should be "Bạch Thị Tú Vân"
❌ Phone "06.01.1999" is not valid  // WRONG - should be "037.685.3930"
⏳ Gemini API rate limit hit (429)  // If appears, wait 1-2 minutes
```

#### 3.4. Check UI

**Success message should appear:**
```
✅ Import successful!
1 candidate imported successfully
```

**In Candidates list:**
- Find: "Bạch Thị Tú Vân"
- Email: bachtuvan.0109@gmail.com
- Phone: 037.685.3930

---

### Bước 4: Verify Database (1 phút)

**Supabase Dashboard → SQL Editor:**

```sql
-- Find the imported candidate
SELECT
  id,
  full_name,
  email,
  phone,
  address,
  gender,
  source,
  created_at
FROM candidates
WHERE email = 'bachtuvan.0109@gmail.com'
ORDER BY created_at DESC
LIMIT 1;
```

**✅ Expected result:**
```
full_name          | Bạch Thị Tú Vân
email              | bachtuvan.0109@gmail.com
phone              | 037.685.3930
address            | Quận Bình Tân, TP.HCM
gender             | (null or auto-detected)
source             | IMPORT
created_at         | 2025-11-03 ...
```

**Check profile:**
```sql
SELECT
  candidate_id,
  cv_summary,
  skills,
  experience_years,
  current_position,
  birthday,
  education,
  language_skills,
  technical_skills
FROM candidate_profiles
WHERE candidate_id = (
  SELECT id FROM candidates
  WHERE email = 'bachtuvan.0109@gmail.com'
);
```

**✅ Expected result:**
```
birthday           | 1999-01-06  (NOT phone number!)
current_position   | Content Marketing
skills             | Sáng tạo nội dung, Content tiếng Anh, tiếng Việt...
experience_years   | 4 (or similar)
education          | ĐẠI HỌC SÀI GÒN, Marketing & truyền thông
```

---

## ✅ Success Checklist

Mark ✓ if PASS:

| Check | Expected | Result |
|-------|----------|--------|
| □ | Migrations ran (33 prompts) | |
| □ | Layout detected: `two_column` | |
| □ | Name: "Bạch Thị Tú Vân" | |
| □ | Email: "bachtuvan.0109@gmail.com" | |
| □ | Phone: "037.685.3930" (not birthday) | |
| □ | Birthday: "1999-01-06" (not phone) | |
| □ | Address: "Quận Bình Tân..." | |
| □ | Position: "Content Marketing" | |
| □ | No company name confusion | |
| □ | Skills extracted (3+) | |

**If 8/10+ ✓ → ✅ PASS! System working correctly!**

---

## 🐛 Troubleshooting

### Issue 1: Migrations failed

**Error:** `Access token not provided`

**Fix:**
```bash
# Login first
npx supabase login

# Then retry
npx supabase db push
```

### Issue 2: Only 12 prompts in database

**Check:**
```sql
SELECT COUNT(*) FROM ai_extraction_prompts;
-- Shows: 12 (should be 33)
```

**Fix:**
```bash
# Migrations didn't run
# Check migration files exist:
dir supabase\migrations\20251103*.sql

# Should see 3 files:
# - 20251103000010_create_ai_extraction_prompts_aligned_with_schema.sql
# - 20251103000020_add_remaining_21_prompts.sql
# - 20251103000030_improve_ai_prompts_for_complex_layout.sql

# Run migrations manually
npx supabase db push
```

### Issue 3: Name extracted wrong

**Console shows:**
```
full_name: "CONTENT MARKETING"  // WRONG
```

**Fix:**
```
Migrations chưa chạy hoặc AI prompts chưa update.

1. Verify prompts:
   SELECT field_name, LEFT(prompt_template, 100)
   FROM ai_extraction_prompts
   WHERE field_name = 'full_name';

2. Should contain: "❌ TUYỆT ĐỐI KHÔNG LẤY: Tên công ty"

3. If not → Re-run migrations
```

### Issue 4: Phone/Birthday swapped

**Database shows:**
```
phone: "06.01.1999"     // WRONG (this is birthday)
birthday: "037.685.3930" // WRONG (this is phone)
```

**Fix:**
```
AI prompts chưa có anti-confusion rules.

Check prompts:
SELECT field_name, prompt_template
FROM ai_extraction_prompts
WHERE field_name IN ('phone', 'birthday');

If prompts don't mention "KHÔNG NHẦM VỚI" → Re-run migration 20251103000030
```

### Issue 5: Rate limit error

**Console shows:**
```
⏳ Gemini API rate limit hit (429)
💡 TIP: Wait 1-2 minutes before importing again
```

**Fix:**
```
✅ System working correctly! (retry logic kicking in)

Just wait:
- Retry 1: 3s
- Retry 2: 6s
- Retry 3: 12s
- Retry 4: 24s
- Retry 5: 48s

If still fails after 5 retries → Wait 1-2 minutes and try again
```

---

## 📊 Performance Benchmarks

**Normal timing:**
```
PDF Upload:         < 1s
Layout Detection:   < 0.5s
Text Reordering:    < 0.5s
AI Extraction:      3-5s (batch mode)
Database Insert:    < 1s
----------------------------------
Total:              5-8s ✅
```

**With rate limit retry:**
```
AI Extraction:      10-20s (with retries)
Total:              12-25s ⚠️ (still acceptable)
```

**If > 30s:**
```
❌ Something wrong
Check:
- Network connection
- Gemini API status
- Database connection
```

---

## 🎯 What to Test Next

After BẠCH TU VAN - AC.pdf works:

1. **CV bảng (Table-based):**
   - Create CV with `│` borders
   - Should detect: `table_based`

2. **CV scan:**
   - Upload scanned PDF
   - Should detect: `image_based`
   - Should trigger OCR

3. **CV infographic:**
   - Upload creative CV with icons
   - Should detect: `infographic`

4. **CV đơn giản:**
   - Upload plain text CV
   - Should detect: `simple_single_column`

---

## 📚 Full Documentation

- [TEST_CV_IMPORT.md](TEST_CV_IMPORT.md) - Detailed test guide
- [SUMMARY_CV_LAYOUTS_SOLUTION.md](SUMMARY_CV_LAYOUTS_SOLUTION.md) - System overview
- [CV_2_COLUMN_LAYOUT_FIX.md](CV_2_COLUMN_LAYOUT_FIX.md) - 2-column details
- [GEMINI_RATE_LIMIT_FIX.md](GEMINI_RATE_LIMIT_FIX.md) - Rate limit handling

---

**Bắt đầu test ngay! 🚀**

1. Double-click `run-migrations.bat`
2. `npm run dev`
3. Upload `BẠCH TU VAN - AC.pdf`
4. Check Console (F12)
5. Verify database

**Expected: ✅ 8/10+ checks PASS**
