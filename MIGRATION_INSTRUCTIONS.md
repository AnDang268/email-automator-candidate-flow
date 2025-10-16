# 🚀 HƯỚNG DẪN CHẠY MIGRATION SQL

## ⚠️ QUAN TRỌNG: Bạn PHẢI chạy SQL này trước khi system hoạt động!

Hiện tại system đang bị hallucination vì **bảng `ai_extraction_prompts` chưa được tạo hoặc chưa có data**.

---

## 📋 BƯỚC 1: Truy cập Supabase Dashboard

1. Mở browser và vào: **https://supabase.com/dashboard**
2. Login vào account của bạn
3. Chọn project: **gfsokdunlgahmjdarwaf**
4. Click vào menu **"SQL Editor"** bên trái

---

## 📋 BƯỚC 2: Chạy Migration SQL - Tạo Table

### Option A: Nếu table CHƯA TỒN TẠI

1. Trong SQL Editor, click **"New Query"**
2. Copy **TOÀN BỘ** nội dung file này: 
   ```
   database/migrations/create-ai-prompts-config.sql
   ```
3. Paste vào SQL Editor
4. Click **RUN** (hoặc nhấn `Ctrl + Enter`)
5. Đợi 5-10 giây
6. Kiểm tra kết quả:
   - Nếu thấy "Success" → ✅ Hoàn tất!
   - Nếu thấy lỗi → Đọc error message và báo lại

### Option B: Nếu table ĐÃ TỒN TẠI nhưng CHƯA CÓ DATA

1. Trong SQL Editor, click **"New Query"**
2. Copy **TOÀN BỘ** nội dung file này:
   ```
   database/migrations/insert-ai-prompts-data-only.sql
   ```
3. Paste vào SQL Editor
4. Click **RUN**
5. Đợi kết quả

---

## 📋 BƯỚC 3: Verify Data

Sau khi chạy xong, chạy query này để kiểm tra:

```sql
SELECT 
  field_name, 
  display_name, 
  priority,
  is_active,
  LEFT(prompt_template, 100) as prompt_preview
FROM ai_extraction_prompts
ORDER BY priority;
```

**✅ EXPECTED RESULT:**

| field_name | display_name | priority | is_active | prompt_preview |
|------------|--------------|----------|-----------|----------------|
| full_name | Tên đầy đủ | 1 | true | Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV... |
| email | Email | 2 | true | Trích xuất ĐỊA CHỈ EMAIL của ứng viên từ CV... |
| phone | Số điện thoại | 3 | true | Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV... |
| experience_years | Số năm kinh nghiệm | 4 | true | Trích xuất SỐ NĂM KINH NGHIỆM làm việc... |
| education | Học vấn | 5 | true | Trích xuất TRÌNH ĐỘ HỌC VẤN cao nhất... |
| salary_expectation | Mức lương mong muốn | 6 | true | Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên... |
| location | Địa điểm làm việc | 7 | true | Trích xuất ĐỊA ĐIỂM LÀM VIỆC mong muốn... |
| career_objectives | Mục tiêu nghề nghiệp | 8 | true | Trích xuất MỤC TIÊU NGHỀ NGHIỆP hoặc tóm tắt... |

**→ Phải có 8 rows!**

---

## 📋 BƯỚC 4: Test trong Application

1. **Reload lại browser** (để clear cache)
2. Mở **DevTools Console** (F12 → Console tab)
3. Vào **Candidates → Import**
4. Toggle **AI Mode = ON** (màu xanh)
5. Upload CV "Châu Văn Lên Ác.pdf"
6. Xem console logs:

### ✅ NẾU THÀNH CÔNG:

```
📝 Basic CV Data: { full_name: "Châu Văn Lên Ác", email: "tantran@vinama.asia", ... }
🤖 AI Prompt-Based Extracted Data: { full_name: "Châu Văn Lên Ác", email: "tantran@vinama.asia", ... }
✅ Validation Report: { validFields: 8, invalidFields: 0, totalFields: 8 }
💾 Final Candidate Data to Import: { full_name: "Châu Văn Lên Ác", ... }
```

→ **Tên ĐÚNG là "Châu Văn Lên Ác"**, KHÔNG phải "Trần Việt Tân Điện" → FIX HALLUCINATION THÀNH CÔNG! 🎉

### ❌ NẾU THẤT BẠI (vẫn dùng fallback):

```
⚠️ AI prompt-based extraction failed, trying fallback...
🔄 Fallback AI Extracted Data: { full_name: "Trần Việt Tân Điện", ... }
```

→ **Vẫn bị hallucination** → Migration chưa chạy hoặc RLS policy block access

---

## 🔧 TROUBLESHOOTING

### Lỗi 1: "relation 'ai_extraction_prompts' does not exist"

**Nguyên nhân:** Table chưa được tạo

**Giải pháp:** Chạy `database/migrations/create-ai-prompts-config.sql` trước

---

### Lỗi 2: "duplicate key value violates unique constraint"

**Nguyên nhân:** Data đã tồn tại (có thể đã insert rồi)

**Giải pháp:** 
```sql
-- Xóa data cũ
DELETE FROM ai_extraction_prompts;

-- Insert lại
-- (copy nội dung file insert-ai-prompts-data-only.sql)
```

---

### Lỗi 3: "permission denied for table ai_extraction_prompts"

**Nguyên nhân:** RLS policy chặn quyền insert

**Giải pháp:**
1. Vào **Authentication → Users**
2. Tìm user account của bạn → Copy UUID
3. Chạy SQL:
```sql
-- Kiểm tra role hiện tại
SELECT * FROM user_roles WHERE user_id = 'YOUR_UUID_HERE';

-- Nếu không có role admin/senior_manager, thêm vào:
INSERT INTO user_roles (user_id, role_name)
VALUES ('YOUR_UUID_HERE', 'admin');
```

---

### Lỗi 4: Console log vẫn thấy "Fallback AI Extracted Data"

**Nguyên nhân:** 
- Migration chưa chạy
- Hoặc RLS policy block SELECT
- Hoặc API key không hợp lệ

**Giải pháp:**
1. Verify data:
```sql
SELECT COUNT(*) FROM ai_extraction_prompts;
-- Phải trả về 8
```

2. Check RLS policy:
```sql
-- Policy cho phép tất cả user đọc prompts active
SELECT * FROM ai_extraction_prompts WHERE is_active = true;
-- Phải thấy 8 rows
```

3. Check API key trong System Admin → AI Tab

---

## 📊 EXPECTED DATABASE STATE

Sau khi migration thành công, database phải có:

### Table: `ai_extraction_prompts`

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| field_name | TEXT | 'full_name', 'email', 'phone'... |
| display_name | TEXT | "Tên đầy đủ", "Email"... |
| prompt_template | TEXT | Chi tiết prompt gửi cho AI |
| example_input | TEXT | Ví dụ input |
| example_output | TEXT | Ví dụ output mong muốn |
| field_type | TEXT | 'string', 'number', 'email'... |
| is_required | BOOLEAN | true/false |
| is_active | BOOLEAN | true (tất cả default = true) |
| priority | INTEGER | 1-8 (thứ tự ưu tiên) |
| validation_regex | TEXT | Regex để validate (optional) |

### Row Count: **8 rows**

### RLS Policies:
- ✅ Admin/Senior Manager: Full access (INSERT, UPDATE, DELETE)
- ✅ All authenticated users: SELECT (read-only)

---

## 🎯 NEXT STEPS

1. ✅ Chạy migration SQL trong Supabase Dashboard
2. ✅ Verify có 8 rows
3. ✅ Test import CV "Châu Văn Lên Ác"
4. ✅ Check console log thấy "🤖 AI Prompt-Based Extracted Data"
5. ✅ Verify database có đúng tên "Châu Văn Lên Ác"
6. ✅ Commit và push nếu OK

---

## 📞 SUPPORT

Nếu gặp lỗi, gửi cho tôi:
1. **Screenshot error** từ Supabase SQL Editor
2. **Console log** từ browser (toàn bộ log từ "📝 Basic CV Data" đến "💾 Final Candidate Data")
3. **Query result** từ `SELECT COUNT(*) FROM ai_extraction_prompts;`

Good luck! 🚀
