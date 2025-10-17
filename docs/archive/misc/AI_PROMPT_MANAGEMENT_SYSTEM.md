# 🤖 AI Prompt Management System

## 📋 Tổng quan

Hệ thống quản lý AI Prompts cho phép **admin cấu hình prompts** để AI trích xuất thông tin từ CV **chính xác hơn**, **tránh hallucination**.

## 🎯 Vấn đề giải quyết

### ❌ Trước khi có AI Prompt Management:
- **Hard-code prompts** trong code → Khó sửa đổi
- **AI hallucination**: Đọc CV "Châu Văn Lên Ác" nhưng extract ra "Trần Việt Tân Điện"
- **Không thể customize** prompts cho từng trường
- **Khó debug**: Không biết AI extract sai ở bước nào

### ✅ Sau khi có AI Prompt Management:
- **UI-based configuration** → Admin sửa prompts qua giao diện
- **Detailed prompts** cho từng field (name, email, experience...)
- **Validation rules** để kiểm tra kết quả extraction
- **Priority system** để kiểm soát thứ tự extraction
- **Example input/output** để AI học chính xác

---

## 🏗️ Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────┐
│                    SYSTEM ADMIN PAGE                        │
│  ┌───────────────┐  ┌───────────────┐  ┌────────────────┐  │
│  │  AI Provider  │  │  AI Prompts   │  │   AI Config    │  │
│  │   Manager     │  │   Manager     │  │     Dialog     │  │
│  └───────────────┘  └───────────────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 AI EXTRACTION PROMPTS TABLE                 │
│  - field_name: full_name, email, phone...                  │
│  - prompt_template: "Trích xuất TÊN ĐẦY ĐỦ..."             │
│  - validation_regex, field_type, priority                  │
│  - example_input, example_output                           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              AI PROMPT BASED EXTRACTOR SERVICE              │
│  1. Load active prompts from database                      │
│  2. For each field: Build detailed prompt                  │
│  3. Call Gemini API with field-specific prompt             │
│  4. Validate result against rules                          │
│  5. Return validated extraction results                    │
└─────────────────────────────────────────────────────────────┐
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  IMPORT CANDIDATES DIALOG                   │
│  - Upload CV → Extract basic data (name, email, phone)     │
│  - Call AIPromptBasedExtractor.extractFromCV()             │
│  - Get validated results for all fields                    │
│  - Save to database                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Files Structure

```
database/
  migrations/
    create-ai-prompts-config.sql       # Database schema + 8 default prompts

src/
  types/
    aiPrompt.ts                         # TypeScript interfaces
  
  services/
    aiPromptService.ts                  # CRUD operations cho prompts
    aiPromptBasedExtractor.ts           # AI extraction engine
  
  components/
    AIPromptManager.tsx                 # UI quản lý prompts
  
  pages/
    SystemAdmin.tsx                     # Integration vào admin page
```

---

## 🗃️ Database Schema

### Table: `ai_extraction_prompts`

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `field_name` | TEXT | Tên field (full_name, email...) |
| `display_name` | TEXT | Tên hiển thị cho user |
| `prompt_template` | TEXT | Template prompt cho AI |
| `example_input` | TEXT | Ví dụ input |
| `example_output` | TEXT | Ví dụ output mong muốn |
| `field_type` | TEXT | string, number, email, phone, date |
| `is_required` | BOOLEAN | Trường bắt buộc? |
| `is_active` | BOOLEAN | Prompt có được sử dụng? |
| `priority` | INTEGER | Thứ tự ưu tiên (nhỏ = cao) |
| `validation_regex` | TEXT | Regex để validate kết quả |

### Default Prompts (8 prompts):

1. **full_name** (Priority 1, Required)
   - Trích xuất TÊN ĐẦY ĐỦ
   - Validation: Phải là tên người thật
   - Example: "Nguyễn Văn A"

2. **email** (Priority 2, Required)
   - Trích xuất ĐỊA CHỈ EMAIL
   - Validation: Format email hợp lệ
   - Example: "nguyen.a@gmail.com"

3. **phone** (Priority 3, Required)
   - Trích xuất SỐ ĐIỆN THOẠI
   - Validation: Format VN (0xxxxxxxxx)
   - Example: "0901234567"

4. **experience_years** (Priority 4)
   - Trích xuất SỐ NĂM KINH NGHIỆM
   - Validation: Số nguyên
   - Example: "5"

5. **education** (Priority 5)
   - Trích xuất TRÌNH ĐỘ HỌC VẤN
   - Example: "Đại học Bách Khoa TPHCM"

6. **salary_expectation** (Priority 6)
   - Trích xuất MỨC LƯƠNG MONG MUỐN (VNĐ)
   - Validation: Số
   - Example: "20000000"

7. **location** (Priority 7)
   - Trích xuất ĐỊA ĐIỂM LÀM VIỆC
   - Example: "TP. Hồ Chí Minh"

8. **career_objectives** (Priority 8)
   - Trích xuất MỤC TIÊU NGHỀ NGHIỆP
   - Example: "Trở thành Senior Backend Developer..."

---

## 🎨 UI - AI Prompt Manager

### Vị trí: System Admin → AI Tab → Button "Quản lý Prompts"

### Tính năng:

#### 1. **Danh sách Prompts**
- Table hiển thị tất cả prompts
- Cột: Thứ tự, Field Name, Tên hiển thị, Prompt, Loại, Bắt buộc, Trạng thái
- Nút ↑↓ để thay đổi priority
- Switch để bật/tắt prompt

#### 2. **Thêm/Sửa Prompt**
Form gồm:
- **Field Name**: `full_name`, `email`, `experience_years`...
- **Tên hiển thị**: "Tên đầy đủ", "Email"...
- **Prompt Template**: Văn bản prompt chi tiết
- **Example Input**: Ví dụ CV text
- **Example Output**: Kết quả mong muốn
- **Loại dữ liệu**: string, number, email, phone, date
- **Thứ tự ưu tiên**: Số nguyên (nhỏ = ưu tiên cao)
- **Validation Regex**: Pattern để validate
- **Trường bắt buộc**: Checkbox
- **Kích hoạt**: Checkbox

#### 3. **Xóa Prompt**
- Button 🗑️ để xóa prompt
- Confirm dialog trước khi xóa

---

## 🔧 Cách sử dụng

### 1. Setup Database

```bash
# Chạy migration để tạo table + default prompts
psql -h <host> -U <user> -d <database> -f database/migrations/create-ai-prompts-config.sql
```

**Hoặc** trên **Supabase Dashboard**:
1. SQL Editor → New query
2. Paste nội dung file `create-ai-prompts-config.sql`
3. Run

### 2. Truy cập UI

1. Login với tài khoản **Admin** hoặc **Senior Manager**
2. Vào **System Admin** page
3. Tab **AI Configuration**
4. Click button **"Quản lý Prompts"**

### 3. Quản lý Prompts

#### Sửa prompt hiện có:
1. Click nút ✏️ (Edit) ở dòng prompt muốn sửa
2. Thay đổi **Prompt Template** hoặc các field khác
3. Click **"Lưu thay đổi"**

#### Thêm prompt mới:
1. Click **"Thêm Prompt"**
2. Nhập **Field Name** (ví dụ: `linkedin_url`)
3. Nhập **Tên hiển thị** (ví dụ: "LinkedIn URL")
4. Viết **Prompt Template**:
   ```
   Trích xuất ĐƯỜNG DẪN LINKEDIN của ứng viên từ CV.
   Yêu cầu:
   - Phải là URL đầy đủ (https://linkedin.com/in/...)
   - Nếu không có, trả về "NOT_FOUND"
   
   Trả về CHÍNH XÁC URL LinkedIn, không tự tạo.
   ```
5. Nhập **Example Input/Output**
6. Chọn **Loại dữ liệu**: `string`
7. Đặt **Thứ tự ưu tiên**: 9 (sau career_objectives)
8. Click **"Tạo Prompt"**

#### Tắt prompt:
- Toggle switch ở cột **Trạng thái** → OFF
- Prompt sẽ không được sử dụng trong extraction

#### Thay đổi thứ tự:
- Click ↑ để tăng priority (lên trên)
- Click ↓ để giảm priority (xuống dưới)

### 4. Test với CV Import

1. Vào **Candidates** page
2. Click **"Import Candidates"**
3. Upload CV (ví dụ: "Châu Văn Lên Ác.pdf")
4. Mở **Console** (F12) để xem logs:
   ```
   📝 Basic CV Data: { full_name, email, phone }
   🤖 AI Extracted Data: { fullName, email, experience, ... }
   💾 Final Candidate Data: { full_name, email, ... }
   ```
5. Kiểm tra kết quả import:
   - Tên có đúng "Châu Văn Lên Ác"?
   - Email, phone, experience có chính xác?

---

## 🔍 How It Works - Chi tiết

### Flow extraction với AI Prompts:

```typescript
// 1. User upload CV
const cvFile = uploadedFile;

// 2. Extract basic data (name, email, phone) từ PDF text
const basicData = await LanguageSpecificCVExtractor.extract(cvFile);
console.log('📝 Basic CV Data:', basicData);

// 3. Get AI Prompt Extractor instance
const extractor = getAIPromptExtractor();
await extractor.initialize(); // Load prompts from database

// 4. Extract all fields using prompts
const results = await extractor.extractFromCV(basicData.extractedText);
/*
results = {
  full_name: { value: 'Châu Văn Lên Ác', validated: true },
  email: { value: 'chau.len@example.com', validated: true },
  phone: { value: '0901234567', validated: true },
  experience_years: { value: 5, validated: true },
  ...
}
*/

// 5. Validate results
const report = extractor.getValidationReport(results);
console.log('Validation Report:', report);
/*
{
  totalFields: 8,
  validFields: 7,
  invalidFields: 1,
  errors: [
    { field: 'email', error: 'Email không đúng định dạng' }
  ]
}
*/

// 6. Map to candidate data
const candidateData = {
  full_name: results.full_name.value,
  email: results.email.value,
  phone: results.phone.value,
  // ...
};

// 7. Save to database
await supabase.from('candidates').insert(candidateData);
```

### Prompt Template Example:

Database có prompt cho `full_name`:
```
Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV. 
Yêu cầu:
- Phải là tên người thật (không phải tên công ty, chức danh)
- Định dạng: Họ + Tên đệm + Tên
- Viết hoa chữ cái đầu mỗi từ
- Ví dụ: "Nguyễn Văn A", "Trần Thị B"

Trả về CHÍNH XÁC tên trong CV, không được tự tạo hoặc đoán.
```

AI Extractor build thành full prompt:
```
[Prompt Template từ database]

QUAN TRỌNG:
- Chỉ trả về GIÁ TRỊ thuần túy, KHÔNG có JSON, KHÔNG có markdown
- Nếu là string thì trả về đúng định dạng
- Nếu KHÔNG TÌM THẤY trong CV, trả về chữ: "NOT_FOUND"
- TUYỆT ĐỐI KHÔNG TỰ TẠO hoặc ĐOÁN thông tin

VÍ DỤ INPUT:
CV có text: "Họ và tên: NGUYỄN VĂN A\nEmail: nguyen.a@example.com"

VÍ DỤ OUTPUT:
Nguyễn Văn A

---

NỘI DUNG CV CẦN EXTRACT:
[CV text của Châu Văn Lên Ác...]

---

Trả về CHÍNH XÁC giá trị của "Tên đầy đủ" (full_name):
```

AI response: `Châu Văn Lên Ác`

Validate:
- ✅ Không phải "NOT_FOUND"
- ✅ Là string
- ✅ Có chữ cái đầu viết hoa
- ✅ Validated: true

---

## 🛡️ Security & RLS

### Row Level Security Policies:

```sql
-- Admin/Senior Manager có full access
CREATE POLICY "Admin full access to ai_extraction_prompts"
  ON ai_extraction_prompts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role_name IN ('admin', 'senior_manager')
    )
  );

-- Tất cả user có thể đọc prompts active (để extract CV)
CREATE POLICY "All users can read ai_extraction_prompts"
  ON ai_extraction_prompts
  FOR SELECT
  TO authenticated
  USING (is_active = true);
```

**Ý nghĩa:**
- ✅ Chỉ **Admin** và **Senior Manager** mới sửa được prompts
- ✅ Tất cả user có thể **đọc prompts active** để extract CV
- ✅ Prompts inactive không hiển thị cho non-admin users

---

## 📊 Ví dụ thực tế

### Case Study: Fix vấn đề "Wrong Person Import"

#### ❌ Vấn đề:
- Upload CV "Châu Văn Lên Ác.pdf"
- Kết quả: Hiển thị "Trần Việt Tân Điện" + email "tantran@vinama.asia"

#### 🔍 Nguyên nhân:
- AI hallucination: Không có prompt chi tiết
- Hard-code prompt generic: "Extract candidate name from resume"
- AI tự tạo thông tin không có trong CV

#### ✅ Giải pháp:
1. **Tạo prompt chi tiết** trong database:
   ```
   Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV.
   QUAN TRỌNG:
   - Trả về CHÍNH XÁC tên trong CV
   - TUYỆT ĐỐI KHÔNG tự tạo hoặc đoán
   - Nếu không tìm thấy, trả về "NOT_FOUND"
   ```

2. **Add validation**:
   - Check tên không phải "NOT_FOUND"
   - Check tên match với basic extraction

3. **Test**:
   - Upload CV "Châu Văn Lên Ác.pdf"
   - Console log: `full_name: { value: 'Châu Văn Lên Ác', validated: true }`
   - ✅ Kết quả đúng!

---

## 🎯 Best Practices

### 1. Viết Prompt Template tốt:
```
✅ TỐT:
Trích xuất EMAIL của ứng viên từ CV.
Yêu cầu:
- Phải có định dạng email hợp lệ (có @ và domain)
- Ưu tiên email cá nhân
- Ví dụ: "nguyen.a@gmail.com"
Trả về CHÍNH XÁC email trong CV, không tự tạo.

❌ TỆ:
Extract email from resume.
```

### 2. Luôn có Example Input/Output:
```
VÍ DỤ INPUT:
CV có text: "Email: nguyen.vana@gmail.com\nPhone: 0901234567"

VÍ DỤ OUTPUT:
nguyen.vana@gmail.com
```

### 3. Sử dụng Validation Regex:
- Email: `^[^\s@]+@[^\s@]+\.[^\s@]+$`
- Phone: `^(\+84|0)[0-9]{9,10}$`
- Name: `^[A-Z][a-z]+(?: [A-Z][a-z]+)*$`

### 4. Priority hợp lý:
- Required fields (name, email, phone): Priority 1-3
- Important fields (experience, education): Priority 4-5
- Optional fields (career objectives): Priority 8+

### 5. Test kỹ sau khi sửa prompt:
1. Sửa prompt
2. Upload 3-5 CV mẫu
3. Check console logs
4. Verify database data
5. Nếu OK → Deploy

---

## 🚀 Deployment

### Production Checklist:

- [ ] Run migration SQL trên production database
- [ ] Verify 8 default prompts được tạo
- [ ] Test RLS policies (non-admin không sửa được prompts)
- [ ] Test CV import với AI Prompt Extractor
- [ ] Monitor AI API usage (Gemini quotas)
- [ ] Setup error logging cho extraction failures

### Migration on Production:

```bash
# Supabase CLI
supabase db push

# Or manual:
# 1. Copy nội dung create-ai-prompts-config.sql
# 2. Supabase Dashboard → SQL Editor → Paste → Run
```

---

## 📈 Future Improvements

1. **Prompt versioning**: Track lịch sử thay đổi prompts
2. **A/B testing**: Test 2 prompts khác nhau, chọn tốt hơn
3. **AI model selection**: Cho phép chọn model (Gemini, GPT, Claude) cho từng field
4. **Prompt templates library**: Thư viện prompts mẫu cho các ngành nghề
5. **Extraction analytics**: Dashboard hiển thị accuracy rate cho từng prompt
6. **Auto-optimize prompts**: AI tự optimize prompts dựa trên validation errors

---

## 🤝 Contributing

Nếu muốn thêm prompt mới hoặc cải thiện prompts hiện có:

1. Test prompt với ít nhất 10 CV mẫu
2. Document ví dụ input/output
3. Add validation regex nếu có
4. Submit PR với description chi tiết

---

## 📞 Support

Nếu gặp vấn đề:
1. Check console logs (F12)
2. Verify prompts trong database (`SELECT * FROM ai_extraction_prompts WHERE is_active = true`)
3. Test API key Gemini
4. Check RLS policies

---

**Tác giả**: GitHub Copilot  
**Ngày tạo**: 2025-01-16  
**Version**: 1.0.0
