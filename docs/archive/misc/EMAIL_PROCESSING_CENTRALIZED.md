# 📧 Email Processing Centralized Knowledge
**📍 SINGLE SOURCE OF TRUTH CHO XỬ LÝ EMAIL**

## 🎯 **KIẾN THỨC QUAN TRỌNG - TRÁNH SỬA SAI**

### 🔧 **Core Service - DUY NHẤT XỬ LÝ EMAIL:**
**File:** `src/services/unifiedEmailService.ts`
**Method chính:** `UnifiedEmailService.processEmailContent()`

### 🎨 **Format Converter - DUY NHẤT XỬ LÝ HTML:**
**File:** `src/utils/emailFormatConverter.ts`
**Method chính:** `EmailFormatConverter.plaintextToHtml()`

---

## 📋 **QUY TẮC TUYỆT ĐỐI:**

### ❌ **KHÔNG BAO GIỜ ĐƯỢC:**
1. **Sửa format email ở component** (BulkEmailDialog, EmailSendDialog, StatusUpdateDialog)
2. **Tạo logic xử lý template mới** ở ngoài UnifiedEmailService
3. **Hardcode color, font, layout** ở bất kỳ đâu khác EmailFormatConverter
4. **Thay đổi logo path** mà không cập nhật tài liệu này

### ✅ **LUÔN LUÔN PHẢI:**
1. **Chỉ sửa EmailFormatConverter** nếu cần thay đổi format
2. **Chỉ sửa UnifiedEmailService** nếu cần thay đổi business logic
3. **Test tất cả 3 cách gửi mail** sau khi sửa
4. **Cập nhật tài liệu này** khi có thay đổi quan trọng

---

## 🔄 **WORKFLOW XỬ LÝ EMAIL (TUYỆT ĐỐI KHÔNG ĐỔI):**

```
1. Component (BulkEmailDialog/EmailSendDialog/StatusUpdateDialog)
    ↓
2. UnifiedEmailService.sendUnifiedEmail()
    ↓
3. UnifiedEmailService.processEmailContent()
    ↓
4. 🎯 CRITICAL: EmailFormatConverter.plaintextToHtml() FIRST (bold {{variables}})
    ↓
5. 🎯 THEN: Variable substitution {{candidateName}} → actual values
    ↓
6. Output: Consistent HTML email with bolded variables
```

### **⚠️ CRITICAL WORKFLOW RULE:**
**ALWAYS format templates BEFORE substituting variables!**
- ❌ **WRONG:** Substitute first → Format → No `{{}}` to bold
- ✅ **RIGHT:** Format first → Bold `{{}}` → Substitute → Bold values

---

## 🎨 **FORMAT STANDARDS (CỐ ĐỊNH):**

### **Logo & Assets:**
- **Logo hiện tại:** `/logo-ktt-do.png` (Logo KTT đỏ)
- **Logo cũ đã xóa:** `/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png`

### **Color Standards:**
- **Text color:** `#000000 !important` (Đen tuyệt đối)
- **NO other colors** - Tất cả phải đen

### **Layout Standards:**
- **Font:** Arial, sans-serif, 14px
- **Line height:** 1.6
- **NO max-width** - Email tự nhiên full-width
- **Bullet points:** margin-left: 20px với dấu •

### **Email Structure:**
```
Kính gửi: Anh/Chị {{candidateName}},

[Nội dung chính với variables auto-bold]

[Chi tiết tùy theo template]

Trân trọng,

[Signature table với logo]
```

---

## 🔧 **TECHNICAL IMPLEMENTATION:**

### **EmailFormatConverter Key Features:**
1. **Variables auto-bold:** `{{candidateName}}` → `<strong>{{candidateName}}</strong>`
2. **Company name bold:** "CÔNG TY TNHH KIÊN THÀNH TÍN" → `<strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong>`
3. **Remove "Liên hệ" sections** completely
4. **Signature replacement** with logo table
5. **Force black color** on ALL elements with `!important`
6. **Natural line breaks** with `<br>` tags

### **UnifiedEmailService Key Features:**
1. **Database template loading** from `email_templates` table
2. **Variable substitution** before format conversion
3. **Consistent error handling** với unified logging
4. **Status tracking** với `SENT_UNIFIED` status

---

## 🚨 **CRITICAL FILES - CHỈ 1 NGƯỜI DUY NHẤT SỬA:**

### **Core Files:**
- `src/utils/emailFormatConverter.ts` - Format processing
- `src/services/unifiedEmailService.ts` - Business logic
- `docs/hr_email_rules_updated.md` - Email rules

### **Component Files (Chỉ gọi service, KHÔNG xử lý format):**
- `src/components/BulkEmailDialog.tsx`
- `src/components/EmailSendDialog.tsx`
- `src/components/StatusUpdateDialog.tsx`

---

## 📝 **CHANGELOG:**

### **2024-09-19 - CRITICAL WORKFLOW ORDER FIX:**
- 🚨 **THE REAL BUG:** Variable bolding workflow order was WRONG!
- 🔍 **ROOT CAUSE:** EmailFormatConverter bolded `{{variables}}` but UnifiedEmailService substituted them FIRST
- 💡 **SOLUTION:** Format FIRST (bold variables), THEN substitute values
- ✅ **RESULT:** `{{candidateName}}` → `<strong>{{candidateName}}</strong>` → `<strong>Linh Nhi</strong>`
- ⚠️ **CRITICAL LESSON:** Template formatting must happen BEFORE variable substitution!

### **2024-09-19 - CRITICAL API BUG FIX:**
- 🚨 **MAJOR BUG FOUND:** API `/email.js` không dùng UnifiedEmailService!
- ✅ **ROOT CAUSE:** Variables không bold, logo không load vì API có logic riêng biệt
- ✅ **FIXED:** Updated `api/email.js convertPlaintextToHTML()` để match với `EmailFormatConverter.ts`
- ✅ **RESULT:** Tất cả 3 cách gửi mail giờ có format thống nhất 100%
- ⚠️ **LESSON:** API endpoints cũng cần follow unified formatting rules

### **2024-09-19 - MAJOR UNIFICATION:**
- ✅ Unified tất cả 3 cách gửi mail qua UnifiedEmailService
- ✅ Fixed màu đen tuyệt đối với `!important`
- ✅ Updated logo từ cũ sang KTT đỏ
- ✅ Removed max-width constraint cho layout tự nhiên

### **Template Variables Mapping:**
```typescript
const variables = {
  candidateName: string,
  candidateTitle: "Anh" | "Chị" | "Anh/Chị", // Based on gender
  position: string,
  companyName: "CÔNG TY TNHH KIÊN THÀNH TÍN",
  contactPerson: "Trần Thùy Ngọc",
  contactPhone: "0919 534 349",
  companyEmail: "nhansu@kienthanhtin.com",
  companyWebsite: "www.kienthanhtin.com",
  interviewDate: string (vi-VN format),
  interviewLocation: "66 An Dương Vương, P. An Lạc, TP. HCM",
  interviewer: string || "Bộ phận Nhân sự",
  startDate: string (vi-VN format),
  salary: string || "Thỏa thuận"
}
```

---

## 🔄 **SOP - STANDARD OPERATING PROCEDURE:**

### **Khi cần sửa email format:**
1. **CHỈ SỬA** `src/utils/emailFormatConverter.ts`
2. **TEST** tất cả 3 cách gửi mail
3. **UPDATE** tài liệu này nếu có thay đổi lớn
4. **COMMIT** với message rõ ràng

### **Khi cần thêm template variable:**
1. **SỬA** `UnifiedEmailService.processEmailContent()`
2. **UPDATE** template trong database
3. **TEST** với real data
4. **UPDATE** variables mapping trong tài liệu này

### **Khi cần debug email:**
1. **CHECK** `email_logs` table với status `SENT_UNIFIED`
2. **VERIFY** template từ `email_templates` table
3. **RUN** manual test qua UI
4. **NEVER** bypass UnifiedEmailService

---

## 🎯 **TESTING CHECKLIST:**

Trước khi commit bất kỳ thay đổi nào:

- [ ] BulkEmailDialog gửi mail đúng format
- [ ] EmailSendDialog gửi mail đúng format
- [ ] StatusUpdateDialog gửi mail đúng format
- [ ] Tất cả text màu đen (#000000)
- [ ] Logo KTT đỏ hiển thị đúng
- [ ] Variables được bold đúng
- [ ] Signature table đúng format
- [ ] Email không bị constraint width
- [ ] Line breaks tự nhiên
- [ ] Không có "Liên hệ" section

---

**⚠️ LƯU Ý QUAN TRỌNG:**
**Tài liệu này là SINGLE SOURCE OF TRUTH cho email processing. Mọi thay đổi phải được cập nhật vào đây để tránh confusion và regression bugs.**