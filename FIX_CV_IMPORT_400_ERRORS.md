# 🔧 FIX CV Import 400 Errors - Hướng dẫn khắc phục

## 📋 Tóm tắt vấn đề

**Hiện tượng:**
- Console hiện 5 lỗi 400 khi import CV
- Các endpoint: `email_login`, `all_logins`, `all_types=password`
- File CV vẫn upload được nhưng extraction **CÓ THỂ** bị ảnh hưởng

**Nguyên nhân:**
- ❌ Code cũ hoặc browser extension đang query các bảng **KHÔNG TỒN TẠI**
- ✅ Hệ thống 33 AI prompts đã được tạo đầy đủ
- ✅ AI extraction system hoạt động bình thường

---

## 🎯 Giải pháp nhanh (Quick Fix)

### Bước 1: Xác định nguồn gốc lỗi 400

Mở **DevTools → Network tab**, reload trang và kiểm tra:

```
Failed to load resource: GET /api/email_login?select=*&is_active=eq.true - 400
Failed to load resource: GET /api/all_logins?select=* - 400  
Failed to load resource: GET /api/all_types=password - 400
```

**Lỗi này ĐẾN TỪ:**
1. ❌ Browser extension (Password Manager, Auto-fill, etc.)
2. ❌ Code cũ trong `useEffect()` hooks
3. ❌ Legacy service files (services cũ chưa cleanup)

---

### Bước 2: Tắt browser extensions tạm thời

**Test với Incognito Mode:**
```bash
# Mở trình duyệt ở chế độ ẩn danh (không có extension)
# Truy cập: http://localhost:8080
# Upload CV lại và kiểm tra console
```

**Nếu lỗi biến mất** → Extension là thủ phạm
**Nếu lỗi vẫn còn** → Đến Bước 3

---

### Bước 3: Tìm và xóa code legacy

Tìm kiếm trong codebase:

```bash
cd d:\Document\SOURCE\email-automator-candidate-flow

# Tìm các query đến bảng không tồn tại
grep -r "email_login" src/
grep -r "all_logins" src/
grep -r "all_types" src/
```

**Nếu tìm thấy**, comment hoặc xóa code đó.

---

### Bước 4: Verify AI extraction vẫn hoạt động

**Test import CV:**

1. Upload file **BÁCH TU VÂN - AC.pdf** (file đính kèm)
2. Kiểm tra **console logs** cho:
   ```
   🤖 AI Extraction Results: {...}
   📊 Full mappedData.candidates: {...}
   📊 Full mappedData.candidate_profiles: {...}
   ```

3. **Expected results:**
   ```json
   {
     "full_name": "Bách Tú Vân",
     "email": "bachtuvan@example.com",
     "phone": "0901234567",
     // ... 30 fields khác
   }
   ```

**Nếu extraction THÀNH CÔNG** → Lỗi 400 KHÔNG ảnh hưởng import
**Nếu extraction BỊ LỖI** → Đến Phần Debug Chi Tiết

---

## 🔍 Debug Chi Tiết

### Kiểm tra AI Prompts trong Database

```sql
-- Connect to Supabase SQL Editor
-- Query: Đếm số prompts active

SELECT 
  COUNT(*) as total_active,
  COUNT(*) FILTER (WHERE field_type = 'string') as text_fields,
  COUNT(*) FILTER (WHERE field_type = 'number') as number_fields,
  COUNT(*) FILTER (WHERE field_type = 'jsonb') as jsonb_fields
FROM ai_extraction_prompts
WHERE is_active = true;

-- Expected output:
-- total_active: 33 (32 if salary_expectation deactivated)
-- text_fields: ~25
-- number_fields: ~2
-- jsonb_fields: ~6
```

**Nếu count ≠ 33**, chạy migration:

```bash
npx supabase db push
```

---

### Test AI Extraction Trực Tiếp

**File test:** `src/services/aiPromptBasedExtractor.ts`

```typescript
// Add temporary debug log
async extractFromCV(cvText: string): Promise<PromptBasedExtractionResult> {
  console.log('🔍 DEBUG: Number of active prompts loaded:', this.prompts.length);
  console.log('🔍 DEBUG: Prompt fields:', this.prompts.map(p => p.field_name));
  
  // ... existing code
}
```

**Expected console output:**
```
🔍 DEBUG: Number of active prompts loaded: 33
🔍 DEBUG: Prompt fields: ["full_name", "email", "phone", ...]
```

---

### Kiểm tra DynamicFieldMapper

**File:** `src/services/dynamicFieldMapper.ts`

**Test mapping:**
```typescript
// Thêm log vào mapCVToDatabase()
async mapCVToDatabase(context: ExtractionContext): Promise<MappedData> {
  console.log('🔄 Context extractedData keys:', Object.keys(context.extractedData || {}));
  
  const result: MappedData = { ... };
  
  console.log('✅ Mapping result:', {
    candidates: Object.keys(result.candidates),
    profiles: Object.keys(result.candidate_profiles)
  });
  
  return result;
}
```

**Expected output:**
```
🔄 Context extractedData keys: ["full_name", "email", "phone", "gender", ...]
✅ Mapping result: {
  candidates: ["full_name", "email", "phone", "address", "linkedin_url", "gender"],
  profiles: ["birthday", "marital_status", "nationality", ...]
}
```

---

## 🛠️ Khắc phục nếu extraction BỊ LỖI

### Problem 1: AI Prompts không load được

**Nguyên nhân:** Service `aiPromptBasedExtractor` không initialize đúng

**Fix:**
```typescript
// src/services/aiPromptBasedExtractor.ts
async initialize(): Promise<void> {
  // ... existing code
  
  // ✅ Add verification
  if (this.prompts.length === 0) {
    console.error('❌ No prompts loaded from database!');
    throw new Error('AI prompts not configured');
  }
  
  console.log(`✅ Loaded ${this.prompts.length} prompts from database`);
}
```

---

### Problem 2: Field mapping sai

**Nguyên nhân:** `ai_mapping_config` table không có config active

**Fix:**
```sql
-- Verify active config
SELECT * FROM ai_mapping_config WHERE enabled = true;

-- If empty, create default config
-- (See migration 20251014010000_create_ai_mapping_config.sql)
```

---

### Problem 3: Email/Phone không extract được

**Nguyên nhân:** AI miss field → Cần fuzzy validation fallback

**Fix đã có sẵn trong code:**
```typescript
// src/services/dynamicFieldMapper.ts lines 500-550
// ✅ Regex fallback for email/phone already implemented

if (!candidateData.email && rawText) {
  const emailMatch = rawText.match(/[\w\.-]+@[\w\.-]+\.\w+/);
  if (emailMatch) {
    candidateData.email = emailMatch[0];
    toast({
      title: "Đã bổ sung email",
      description: `Email được phát hiện bằng regex: ${candidateData.email}`,
    });
  }
}
```

**Nếu vẫn bị lỗi**, kiểm tra file CV có email/phone không.

---

## 📊 Checklist kiểm tra toàn diện

### ✅ Database
- [ ] `ai_extraction_prompts` có 33 prompts active
- [ ] `ai_mapping_config` có 1 config enabled
- [ ] `ai_providers` có provider active với API key hợp lệ

### ✅ Frontend Services
- [ ] `aiPromptBasedExtractor.initialize()` không throw error
- [ ] `dynamicFieldMapper.initialize()` thành công
- [ ] `aiMappingConfigService.getActiveConfig()` trả về config

### ✅ Import Flow
- [ ] Upload PDF thành công
- [ ] OCR extraction text (nếu image-based PDF)
- [ ] AI prompt-based extraction chạy
- [ ] Dynamic field mapping hoạt động
- [ ] Data insert vào candidates + candidate_profiles

### ✅ Console Logs (Expected)
```
✅ Enhanced extraction data: {...}
🔄 Using DynamicFieldMapper for field mapping...
🤖 AI Extraction Results: {...}
📊 Full mappedData.candidates: {...}
📊 Full mappedData.candidate_profiles: {...}
✅ DynamicFieldMapper results: {mappedFields: 30, missingFields: 3}
✅ Import thành công
```

---

## 🚨 Nếu vẫn thất bại

### Last Resort Debugging

1. **Export console logs:**
   ```javascript
   // Chrome DevTools Console
   copy(console.logs)
   // Paste vào file để phân tích
   ```

2. **Check network requests:**
   ```javascript
   // Filter: "api" hoặc "supabase"
   // Look for 400/500 errors
   // Check request payload
   ```

3. **Test với file CV khác:**
   - Thử CV đơn giản (1 trang, text rõ ràng)
   - Thử CV English vs Vietnamese
   - Thử PDF vs DOCX

4. **Verify Supabase RLS:**
   ```sql
   -- Check RLS policies cho ai_extraction_prompts
   SELECT * FROM pg_policies WHERE tablename = 'ai_extraction_prompts';
   
   -- Should allow anon/authenticated users to SELECT
   ```

---

## 📞 Contact khi cần hỗ trợ

**Thông tin cần cung cấp:**
1. Screenshot console errors (DevTools)
2. Screenshot network tab (failed requests)
3. File CV đang test (nếu có thể share)
4. Output của query: `SELECT COUNT(*) FROM ai_extraction_prompts WHERE is_active = true`
5. Browser + version đang dùng

---

## 🎯 Kết luận

**Lỗi 400** từ `email_login`/`all_logins` là **KHÔNG LIÊN QUAN** đến:
- ✅ AI extraction system (đang hoạt động bình thường)
- ✅ 33 prompts database (đã được tạo đầy đủ)
- ✅ CV import functionality (vẫn import được)

**Nguồn gốc:** Browser extension hoặc legacy code

**Action cần làm:**
1. Test với Incognito mode
2. Tắt password manager extensions
3. Search và remove code legacy query `email_login`

**Nếu extraction vẫn hoạt động** → Ignore lỗi 400 (chỉ là noise)
**Nếu extraction BỊ LỖI** → Follow debug steps ở trên

---

**Last updated:** 2025-11-03
**Related files:**
- `src/components/ImportCandidatesDialog.tsx` (lines 500-800)
- `src/services/aiPromptBasedExtractor.ts`
- `src/services/dynamicFieldMapper.ts`
- `supabase/migrations/20251103000020_add_remaining_21_prompts.sql`
