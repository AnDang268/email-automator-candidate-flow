# 🧪 Test Guide - CV Import với BẠCH TU VAN - AC.pdf

## ✅ Checklist trước khi test

### 1. Chạy migrations (REQUIRED)

```bash
# Login to Supabase
npx supabase login

# Push migrations để update AI prompts
npx supabase db push
```

**Migrations cần chạy:**
- ✅ `20251103000010_create_ai_extraction_prompts_aligned_with_schema.sql` (12 prompts)
- ✅ `20251103000020_add_remaining_21_prompts.sql` (21 prompts)
- ✅ `20251103000030_improve_ai_prompts_for_complex_layout.sql` (cải thiện prompts)

**Verify migrations:**
```sql
SELECT field_name, display_name, priority
FROM ai_extraction_prompts
ORDER BY priority;

-- Expected: 33 prompts
-- (6 for candidates + 27 for candidate_profiles)
```

---

## 🎯 Test Case: BẠCH TU VAN - AC.pdf

### File info:
- **Tên file:** BẠCH TU VAN - AC.pdf
- **Size:** 363.8 KB
- **Layout:** 2-column (sidebar trái + main phải)
- **Expected layout detection:** `two_column` (70-80% confidence)

### Thông tin chính xác cần extract:

```
✅ EXPECTED RESULTS:
┌────────────────────────────────────────────┐
│ full_name:        "Bạch Thị Tú Vân"       │
│                   NOT "CONTENT MARKETING"  │
│                   NOT "CÔNG TY..."         │
│                                            │
│ email:            "bachtuvan.0109@gmail.com" │
│                                            │
│ phone:            "037.685.3930"           │
│                   NOT "06.01.1999"         │
│                                            │
│ birthday:         "06/01/1999"             │
│                   NOT "037.685.3930"       │
│                                            │
│ address:          "Quận Bình Tân, TP.HCM"  │
│                                            │
│ current_position: "Content Marketing"      │
│                   (vị trí mục tiêu)        │
│                                            │
│ gender:           null hoặc auto-detect    │
└────────────────────────────────────────────┘

WORK EXPERIENCE (3 công ty):
1. CÔNG TY CP TRUYỀN THÔNG DG MEDIA
   - Thời gian: 7/2022 - 9/2024
   - Vị trí: Content Marketing

2. CÔNG TY TNHH TM DV LINH SAN
   - Thời gian: 10/2021 - 6/2022
   - Vị trí: Content Marketing

3. CÔNG TY TRUYỀN THÔNG TT SOLUTIONS
   - Thời gian: 4/2020 - 8/2021
   - Vị trí: Content Marketing Parttime

EDUCATION:
- Trường: ĐẠI HỌC SÀI GÒN
- Chuyên ngành: Marketing & truyền thông
- GPA: 3.18/4.0
- Thời gian: 2017 - 2021

SKILLS:
- Sáng tạo nội dung
- Xây dựng chiến lược nội dung
- Content tiếng Anh, tiếng Việt
- Tiếng Anh giao tiếp
- Microsoft Office
- Ứng dụng AI trong công việc
- Edit video Capcut, Canva
- Quản trị website, social

CERTIFICATES:
- Content Marketing - Hubspot Academy
- Digital Marketing Strategy - Hubspot Academy
- Toeic: 695
- Media Team "Run For The Heart Việt Nam 2018"
```

---

## 📋 Hướng dẫn test chi tiết

### Bước 1: Mở app và vào Import Candidates

```
1. Chạy dev server:
   npm run dev

2. Mở browser: http://localhost:5173

3. Vào menu: Candidates → Import Candidates
```

### Bước 2: Configure AI Mode

```
✅ Bật "AI Mode" (toggle switch)
✅ Verify: "AI provider configured" message hiện
```

### Bước 3: Upload file

```
1. Click "Choose File" hoặc drag & drop
2. Select: "BẠCH TU VAN - AC.pdf"
3. Click "Import"
```

### Bước 4: Monitor Console (F12)

**Expected console output:**

```javascript
// 1. Layout Detection
🔍 CV Layout detected: two_column (75% confidence)
📋 Indicators: Skills appear before Work (distance: 350), Contact info in middle of text

// 2. Multi-column Reordering
📋 Applying multi-column reordering...
📝 Reordering multi-column text for better AI parsing...
✅ Reordering completed: 2840 → 2915 chars

// 3. AI Extraction
🤖 Using AI Prompt-Based Extractor for intelligent CV extraction (AI Mode enabled)
🚀 Attempting BATCH AI extraction (1 call for all fields)...

// 4. Validation
✅ BATCH extraction successful!
🔍 Validating extracted name: "Bạch Thị Tú Vân"
✅ Fuzzy validation passed for full_name (95% confidence)

// 5. Database Insert
✅ Candidate created with ID: [uuid]
✅ Candidate profile created for: [uuid]
```

**⚠️ Watch for these ERRORS (should NOT appear):**

```javascript
❌ Name "CONTENT MARKETING" is not valid (WRONG - should be "Bạch Thị Tú Vân")
❌ Phone "06.01.1999" is not valid (WRONG - should be "037.685.3930")
❌ Email validation failed
❌ AI extraction failed
⏳ Gemini API rate limit hit (429) // If this appears, wait 1-2 minutes
```

### Bước 5: Verify trong Database

```sql
-- Check candidate record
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
WHERE email = 'bachtuvan.0109@gmail.com';

-- Expected:
-- full_name: "Bạch Thị Tú Vân" (NOT "CONTENT MARKETING")
-- email: "bachtuvan.0109@gmail.com"
-- phone: "037.685.3930" (NOT "06.01.1999")
-- address: "Quận Bình Tân, TP.HCM"

-- Check profile record
SELECT
  candidate_id,
  cv_summary,
  skills,
  experience_years,
  education,
  current_position,
  birthday
FROM candidate_profiles
WHERE candidate_id = (
  SELECT id FROM candidates WHERE email = 'bachtuvan.0109@gmail.com'
);

-- Expected:
-- birthday: "1999-01-06" (NOT phone number)
-- current_position: "Content Marketing"
-- skills: contains "Sáng tạo nội dung", "Content tiếng Anh"
-- education: contains "ĐẠI HỌC SÀI GÒN"
```

### Bước 6: Check UI Display

```
1. Go to Candidates list
2. Find "Bạch Thị Tú Vân"
3. Click to view details
4. Verify all fields populated correctly
```

---

## 🐛 Troubleshooting

### Issue 1: "No AI provider configured"

**Solution:**
```
1. Go to System Admin → AI/ML tab
2. Add Gemini API key
3. Set as active provider
4. Retry import
```

### Issue 2: 429 Rate Limit Error

**Console shows:**
```
⏳ Gemini API rate limit hit (429). Waiting 3s before retry...
💡 TIP: If this persists, wait 1-2 minutes before importing again.
```

**Solution:**
```
1. Wait 1-2 minutes
2. Don't spam click Import button
3. Import 1 file at a time
4. Consider upgrading Gemini API (if importing many CVs)
```

### Issue 3: Name extracted wrong (e.g., "CONTENT MARKETING")

**This means AI prompts NOT updated yet.**

**Solution:**
```bash
# Run migrations
npx supabase db push

# Verify prompts in database
SELECT field_name, LEFT(prompt_template, 100)
FROM ai_extraction_prompts
WHERE field_name = 'full_name';

# Should see: "Trích xuất TÊN ĐẦY ĐỦ... ❌ TUYỆT ĐỐI KHÔNG LẤY: Tên công ty..."
```

### Issue 4: Phone/Birthday swapped

**Console shows:**
```
phone: "06.01.1999"  // WRONG
birthday: "037.685.3930"  // WRONG
```

**Solution:**
```
Migrations chưa chạy hoặc AI prompts chưa update.

Verify:
SELECT field_name, prompt_template
FROM ai_extraction_prompts
WHERE field_name IN ('phone', 'birthday');

Expected:
- phone prompt: "⚠️ TUYỆT ĐỐI KHÔNG NHẦM VỚI: Ngày sinh (VD: 06.01.1999)"
- birthday prompt: "⚠️ TUYỆT ĐỐI KHÔNG NHẦM VỚI: Số điện thoại (VD: 037.685.3930)"
```

### Issue 5: Layout not detected

**Console shows:**
```
🔍 CV Layout detected: unknown (0% confidence)
```

**Solution:**
```
1. Check if text extracted properly (not empty)
2. View extracted text in Console
3. If text is garbled → Try OCR mode
4. If text is good but not detected → File a bug report
```

---

## ✅ Success Criteria

Import được coi là **THÀNH CÔNG** nếu:

| Criteria | Expected | Status |
|----------|----------|--------|
| Layout detected | `two_column` (70%+ confidence) | □ |
| Name extracted | "Bạch Thị Tú Vân" | □ |
| Email extracted | "bachtuvan.0109@gmail.com" | □ |
| Phone extracted | "037.685.3930" | □ |
| Birthday extracted | "06/01/1999" hoặc "1999-01-06" | □ |
| No company name confusion | NOT "CONTENT MARKETING", NOT "CÔNG TY..." | □ |
| No phone/birthday swap | Phone ≠ ngày sinh | □ |
| Work experience | 3 công ty extracted | □ |
| Education | ĐẠI HỌC SÀI GÒN found | □ |
| Skills | At least 3 skills extracted | □ |

**Pass rate:** 8/10+ = ✅ PASS

---

## 📊 Performance Benchmarks

**Expected timing:**

```
PDF Upload:           < 1s
Layout Detection:     < 0.5s
Text Reordering:      < 0.5s
AI Extraction:        3-5s (với retry nếu hit rate limit)
Database Insert:      < 1s
Total:                5-8s
```

**If slower than 15s:**
- Check network connection
- Check Gemini API response time
- Check if hitting rate limits

---

## 🔄 Next Steps After Test

### If PASS (8/10+):
```
✅ System working correctly
✅ Ready for production use
✅ Can import other CVs

Next:
- Test with different CV types (table, scan, infographic)
- Import batch of CVs
- Monitor rate limits
```

### If FAIL (< 8/10):
```
❌ Need debugging

Action items:
1. Check which field(s) failed
2. Review Console logs
3. Verify migrations ran
4. Check AI prompts in database
5. File bug report with:
   - Failed field(s)
   - Console logs
   - Expected vs Actual
```

---

## 📞 Support

Nếu gặp vấn đề:

1. **Check docs:**
   - [CV_2_COLUMN_LAYOUT_FIX.md](CV_2_COLUMN_LAYOUT_FIX.md)
   - [GEMINI_RATE_LIMIT_FIX.md](GEMINI_RATE_LIMIT_FIX.md)
   - [SUMMARY_CV_LAYOUTS_SOLUTION.md](SUMMARY_CV_LAYOUTS_SOLUTION.md)

2. **Console logs:**
   - F12 → Console tab
   - Copy full logs
   - Share in bug report

3. **Database query:**
   ```sql
   SELECT * FROM candidates
   WHERE email = 'bachtuvan.0109@gmail.com';
   ```

---

**Good luck with testing! 🚀**
