# 🔧 FIX REPORT - AI/OCR Configuration Issues

**Ngày:** 2025-11-01
**Status:** 🟡 Partial - Manual step required

---

## ✅ ĐÃ FIX

### 1. Thêm provider_type cho AI providers

**Vấn đề:** Service `simpleAIProviderService` expect column `provider_type` nhưng không có trong database.

**Fix:**
```bash
✅ Đã chạy: npx tsx fix-missing-provider-type.ts
```

**Kết quả:**
- ✅ Created `ai.providers.gemini.provider_type = google`
- ✅ Created `ai.providers.openai.provider_type = openai`
- ✅ Created `ai.providers.claude.provider_type = anthropic`

---

### 2. Tạo RLS Policy Scripts

**Đã tạo:**
- ✅ `apply-rls-fix.ts` - Auto-apply RLS fix
- ✅ `debug-rls-issue.ts` - Debug RLS problems
- ✅ `force-fix-rls.sql` - Manual SQL fix

---

## 🔴 CẦN FIX THỦ CÔNG

### RLS Policy Issue - CRITICAL

**Vấn đề phát hiện:**

Qua `debug-rls-issue.ts`, tôi phát hiện:
```
✅ ANON can read 11 rows from app_config (total)
❌ ANON can read 0 rows with category='ai'
```

**Nguyên nhân:**
RLS policy hiện tại KHÔNG cho phép ANON đọc category='ai'.

**Diagnostic details:**
```
Test filters với ANON key:
- All app_config: 11 rows ✅
- Category = 'ai': 0 rows ❌
- is_active = true: 11 rows ✅
- Both filters (category='ai' AND is_active=true): 0 rows ❌
```

**Kết luận:** Policy chúng ta tạo bằng script KHÔNG được apply, hoặc có policy khác đang override.

---

### CÁCH FIX (Chọn 1 trong 2)

#### **OPTION 1: Qua Supabase Dashboard (Recommended)**

1. Mở **Supabase Dashboard**: https://supabase.com/dashboard
2. Chọn project: `gfsokdunlgahmjdarwaf`
3. Vào **Authentication** → **Policies**
4. Tìm table `app_config`
5. Click **"New Policy"** → **"Create a policy from scratch"**

**Policy config:**
```
Policy name: anon_can_read_public_system_ai_ocr
Allowed operation: SELECT
Target roles: anon

USING expression:
(is_active = true) AND (category = ANY(ARRAY['public'::text, 'system'::text, 'ai'::text, 'ocr'::text]))
```

6. Click **"Save policy"**

---

#### **OPTION 2: Qua SQL Editor**

1. Mở **Supabase Dashboard** → **SQL Editor**
2. Copy & paste nội dung file `force-fix-rls.sql`
3. Click **"Run"**

```sql
-- Drop existing ANON policies
DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;
DROP POLICY IF EXISTS "Allow anon users to read public and ai configs" ON app_config;

-- Create new policy
CREATE POLICY "anon_can_read_public_system_ai_ocr"
  ON app_config
  FOR SELECT
  TO anon
  USING (
    is_active = true
    AND category IN ('public', 'system', 'ai', 'ocr')
  );
```

---

### VERIFICATION

Sau khi apply policy thủ công, chạy:

```bash
npx tsx debug-rls-issue.ts
```

**Expected output:**
```
2️⃣ Testing with ANON KEY (respects RLS)...
✅ ANON can read 21 rows  # <-- Should be > 0 now

3️⃣ Testing ANON with different filters...
   ✅ All app_config: 51 rows
   ✅ Category = ai: 21 rows  # <-- Should be > 0 now
   ✅ is_active = true: 51 rows
   ✅ Both filters: 21 rows  # <-- Should be > 0 now
```

**Then test UI:**
1. Open browser → `http://localhost:5173` (or your dev URL)
2. Go to **Settings** → **AI Configuration**
3. Should see:
   - ✅ Gemini (enabled)
   - ⚪ OpenAI (disabled)
   - ⚪ Claude (disabled)

---

## 🟡 PENDING FIXES

### 1. Initialize AI Prompts

**Vấn đề:** Service `aiPromptBasedExtractor` expect prompts từ database nhưng chưa có.

**TODO:**
Cần insert prompts vào `app_config` với pattern `ai.prompts.{field_name}`.

**Example prompts cần có:**
```
ai.prompts.full_name
ai.prompts.email
ai.prompts.phone
ai.prompts.experience
ai.prompts.education
ai.prompts.skills
```

**Script to create:** `initialize-ai-prompts.ts`

---

### 2. Fix ai_mapping_config Query Errors

**Vấn đề:** Query error `column ai_mapping_config.field_name does not exist`

**Location:** `aiMappingConfigService.ts`

**TODO:**
1. Check actual schema of `ai_mapping_config` table
2. Update service queries to match schema
3. Test queries

---

## 📋 SUMMARY

### What We Did:
1. ✅ Added provider_type to AI provider configs
2. ✅ Created RLS fix scripts
3. ✅ Debugged RLS issue and identified root cause
4. ✅ Created manual fix instructions

### What Needs Manual Action:
1. 🔴 **Apply RLS policy via Supabase Dashboard** (5 minutes)
2. 🟡 Initialize AI prompts (15 minutes)
3. 🟡 Fix ai_mapping_config queries (15 minutes)

### Total Effort Remaining:
**~35 minutes** to complete all fixes

---

## 🎯 NEXT STEPS

**Immediate (Do this now):**
```
1. Go to Supabase Dashboard
2. Apply RLS policy (see instructions above)
3. Run verification: npx tsx debug-rls-issue.ts
4. Test UI: Open Settings → AI Configuration
```

**After RLS fix works:**
```
5. Initialize AI prompts (we'll create script)
6. Fix ai_mapping_config queries (code update)
7. Test import flow end-to-end
```

---

## 📞 SUPPORT FILES

- `force-fix-rls.sql` - Manual SQL to run
- `debug-rls-issue.ts` - Diagnostic script
- `fix-missing-provider-type.ts` - Provider type fix (already ran)
- `comprehensive-system-check.ts` - Full system check

---

**Generated:** 2025-11-01
**Status:** Waiting for manual RLS policy application
**ETA to 100%:** 35 minutes after RLS fix
