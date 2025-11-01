# 🔧 Hướng Dẫn Fix - AI Configuration Không Load

## ✅ Đã Xác Định Vấn Đề

**Database có data:** ✅ 27 AI configs (gemini, openai, claude)
**Vấn đề:** ❌ RLS policy đang block ANON không đọc được category='ai'

---

## 📋 Bước Fix (5 phút)

### Bước 1: Mở Supabase Dashboard

1. Vào [Supabase Dashboard](https://supabase.com/dashboard)
2. Chọn project của bạn
3. Click **SQL Editor** (icon </> ở sidebar bên trái)

### Bước 2: Chạy SQL Fix

1. Click **New Query** (nút + ở góc trên)
2. Copy TOÀN BỘ nội dung file: **[RUN_THIS_IN_SUPABASE.sql](./RUN_THIS_IN_SUPABASE.sql)**
3. Paste vào SQL Editor
4. Click **RUN** (hoặc Ctrl+Enter)

### Bước 3: Xác Nhận

Nếu thành công, bạn sẽ thấy:
```
result
---------------------------------------------------
Policy created successfully! ANON can now read AI/OCR configs.
```

---

## 🧪 Kiểm Tra

Sau khi chạy SQL, refresh trang web của bạn:

```
Settings → AI Configuration
```

**Sẽ thấy:**
- ✅ Gemini 2.5 Flash (enabled)
- ✅ GPT-4o Mini (disabled)
- ✅ Claude 3.5 Sonnet (disabled)

---

## 🔍 Nếu Vẫn Không Thấy

Chạy script kiểm tra:

```bash
npx tsx check-current-state.ts
```

**Nếu output là:**
```
✅ Data EXISTS in database
✅ RLS policy is WORKING (ANON can read AI configs)
```

→ **Thành công!** Refresh browser

**Nếu output là:**
```
✅ Data EXISTS in database
❌ RLS policy is BLOCKING
```

→ **SQL chưa chạy đúng**. Thử lại Bước 2

---

## 📊 Thông Tin Data Hiện Tại

**SERVICE ROLE có thể thấy:**
- ✅ 27 AI provider configs
- ✅ 3 providers: gemini, openai, claude
- ✅ Đầy đủ: endpoint, enabled, model, api_key, temperature, max_tokens, priority, provider_type, name

**ANON hiện tại:**
- ❌ 0 AI configs (bị RLS block)
- ✅ 11 configs khác (category='public'/'system')

**Sau khi fix RLS:**
- ✅ 27 AI configs (có thể đọc)

---

## 💡 Giải Thích Vấn Đề

### RLS Policy Cũ (Sai)
```sql
USING (category IN ('public', 'system'))  -- ❌ Không có 'ai'
```

### RLS Policy Mới (Đúng)
```sql
USING (category IN ('public', 'system', 'ai', 'ocr'))  -- ✅ Có 'ai'
```

### Tại Sao Cần Fix?

AI configs có `category = 'ai'`:
- `ai.providers.gemini.model`
- `ai.providers.gemini.enabled`
- `ai.providers.gemini.api_key`
- ...

RLS policy cũ chỉ cho phép `category IN ('public', 'system')` → Block hết configs có category='ai'

---

## 🎯 Sau Khi Fix

**Frontend sẽ:**
1. ✅ Load được AI providers
2. ✅ Hiển thị status (enabled/disabled)
3. ✅ Cho phép configure API keys
4. ✅ Cho phép enable/disable providers

**KHÔNG cần:**
- ❌ Khởi tạo lại providers (đã có sẵn 27 configs)
- ❌ Import data (data đã đầy đủ)
- ❌ Restart server (chỉ cần refresh browser)

---

## 📞 Nếu Cần Hỗ Trợ

**Kiểm tra state hiện tại:**
```bash
npx tsx check-current-state.ts
```

**Check RLS policies:**
```sql
SELECT * FROM pg_policies WHERE tablename = 'app_config';
```

**Count AI configs:**
```sql
SELECT COUNT(*) FROM app_config WHERE category = 'ai' AND is_active = true;
-- Expected: 27
```

---

**Status:** Chờ bạn chạy SQL trong Supabase Dashboard
**File cần chạy:** [RUN_THIS_IN_SUPABASE.sql](./RUN_THIS_IN_SUPABASE.sql)
**Time:** < 5 phút
