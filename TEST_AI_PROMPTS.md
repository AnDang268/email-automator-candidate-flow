# 🧪 TEST AI PROMPT-BASED EXTRACTION

## ✅ Setup Complete Checklist

- [x] SQL Migration đã chạy: `SELECT COUNT(*) FROM ai_extraction_prompts` = 8
- [x] UI Quản lý Prompts hoạt động
- [x] Code đã deploy lên production (commit: 0833f3d)
- [x] Console không có lỗi

## 🎯 Test Cases

### Test Case 1: CV "Châu Văn Lên Ác"
**File:** `CHAU_VAN_LEN_AC.pdf`

**Expected Behavior:**
```javascript
// Console should show:
🤖 AI Prompt-Based Extracted Data: {
  fullName: "Châu Văn Lên Ác",  // NOT "Trần Việt Tân Điện"
  email: "chauvanlenac@...",
  phone: "...",
  experience: <number>,
  education: "...",
  // ... other fields
}

✅ Validation Report: {
  totalFields: 8,
  validFields: 6-8,  // Depends on CV content
  invalidFields: 0-2,
  errors: [...]
}
```

**Verification Steps:**
1. Open **Candidates** → **Import Candidates**
2. Toggle **AI Mode = ON** (critical!)
3. Upload `CHAU_VAN_LEN_AC.pdf`
4. Open **Console** (F12)
5. Check logs for `🤖 AI Prompt-Based Extracted Data`
6. Verify `fullName` = "Châu Văn Lên Ác"
7. Check database:
   ```sql
   SELECT full_name, email, experience_years, education, career_objectives
   FROM candidates 
   WHERE full_name ILIKE '%Châu Văn Lên Ác%'
   ORDER BY created_at DESC 
   LIMIT 1;
   ```

**Success Criteria:**
- ✅ Console shows `🤖 AI Prompt-Based Extracted Data`
- ✅ Name = "Châu Văn Lên Ác" (no hallucination)
- ✅ At least 6/8 fields extracted correctly
- ✅ Database record created with correct info

---

### Test Case 2: CV "Trần Lâm Minh Quyền"
**File:** `TRAN_LAM_MINH_QUYEN.pdf`

**Expected Behavior:**
```javascript
🤖 AI Prompt-Based Extracted Data: {
  fullName: "Trần Lâm Minh Quyền",
  email: "...",
  phone: "...",
  // ... complete profile
}
```

**Verification Steps:**
Same as Test Case 1

---

### Test Case 3: AI Mode OFF
**Purpose:** Verify fallback behavior

**Steps:**
1. Toggle **AI Mode = OFF**
2. Upload any CV
3. Check Console

**Expected:**
- Console shows: `⚠️ Chỉ trích xuất được thông tin cơ bản`
- Only extracts: name, email, phone
- No detailed profile fields

---

## 🐛 Debugging Guide

### Issue 1: Console shows `🔄 Fallback AI Extracted Data`
**Cause:** AI Prompt-Based Extraction failed

**Debug Steps:**
1. Check API key:
   ```sql
   SELECT * FROM ai_providers WHERE provider_name = 'gemini';
   ```
2. Check prompts loaded:
   ```sql
   SELECT COUNT(*) FROM ai_extraction_prompts WHERE is_active = true;
   ```
3. Check browser Console for actual error
4. Check Network tab for API calls

---

### Issue 2: Wrong name extracted (Hallucination)
**Cause:** Prompts not strict enough

**Fix:**
1. Open **System Admin** → **Cấu hình AI** → **Quản lý Prompts**
2. Edit prompt for `full_name`
3. Add more strict instructions:
   ```
   QUAN TRỌNG - ĐỌC KỸ:
   - Trích xuất CHÍNH XÁC tên từ CV
   - TUYỆT ĐỐI KHÔNG tự tạo hoặc đoán tên
   - TUYỆT ĐỐI KHÔNG dùng tên từ ví dụ
   - Nếu không tìm thấy tên rõ ràng → trả về "NOT_FOUND"
   ```
4. Test lại

---

### Issue 3: No console logs at all
**Possible causes:**
1. AI Mode = OFF (must be ON!)
2. Browser cache (hard refresh: Ctrl+Shift+R)
3. JavaScript disabled
4. Check if upload is actually processing

---

## 📊 Expected Console Output

### Success Case:
```
📝 Basic CV Data: { full_name: "Châu Văn Lên Ác", ... }
🤖 AI Prompt-Based Extracted Data: { fullName: "Châu Văn Lên Ác", ... }
✅ Validation Report: { validFields: 7, invalidFields: 1, ... }
```

### Fallback Case:
```
📝 Basic CV Data: { full_name: "...", ... }
⚠️ AI prompt-based extraction failed, trying fallback...
🔄 Fallback AI Extracted Data: { fullName: "...", ... }
```

### Failure Case:
```
📝 Basic CV Data: { full_name: "...", ... }
⚠️ AI prompt-based extraction failed, trying fallback...
❌ All AI extraction methods failed, using basic data only
```

---

## 🎯 Success Criteria Summary

**System is working correctly when:**

1. ✅ **No hallucination**: CV "Châu Văn Lên Ác" extracts correct name
2. ✅ **Console logs visible**: Shows `🤖 AI Prompt-Based Extracted Data`
3. ✅ **Validation works**: Shows validation report with field counts
4. ✅ **Database accurate**: Records saved with correct information
5. ✅ **Fallback functional**: Falls back gracefully if AI fails
6. ✅ **AI Mode toggle**: OFF mode uses basic extraction only

---

## 📝 Test Results Template

**Date:** _____________________
**Tester:** ____________________

### Test 1: CV Châu Văn Lên Ác
- [ ] Console shows `🤖 AI Prompt-Based`
- [ ] Name correct: "Châu Văn Lên Ác"
- [ ] Fields extracted: ___/8
- [ ] Database record OK
- **Issues:** ___________________

### Test 2: CV Trần Lâm Minh Quyền  
- [ ] Console shows `🤖 AI Prompt-Based`
- [ ] Name correct
- [ ] Fields extracted: ___/8
- [ ] Database record OK
- **Issues:** ___________________

### Test 3: AI Mode OFF
- [ ] Shows basic extraction warning
- [ ] Only 3 fields (name, email, phone)
- **Issues:** ___________________

---

## 🚀 Next Steps if Tests Pass

1. Monitor production for 24 hours
2. Collect real CV samples for testing
3. Fine-tune prompts based on extraction accuracy
4. Train HR team on new AI Prompt Manager
5. Document common issues and solutions

---

## 📞 Support

If tests fail:
1. Copy console logs
2. Take screenshot of UI
3. Export database query results
4. Provide to dev team for debugging
