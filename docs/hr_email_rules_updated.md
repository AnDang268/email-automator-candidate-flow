# 📧 HR Email Rules & Guidelines - Kiên Thành Tín

## 🎯 **QUY TẮC CHUNG CHO DEV**

### ❌ **KHÔNG BAO GIỜ ĐƯỢC:**
1. **Thêm tiêu đề email** (THƯ MỜI PHỎNG VẤN, THƯ THÔNG BÁO, v.v.)
2. **Thêm tên công ty ở đầu** (CÔNG TY TNHH KIÊN THÀNH TÍN)
3. **Sử dụng emoji** trong email templates (📧, 📞, 🌐, 💼, v.v.)
4. **Thêm background màu** hoặc highlighting
5. **Tạo border** hoặc khung xung quanh nội dung
6. **Sửa đổi format** mà không có sự đồng ý

### ✅ **LUÔN LUÔN PHẢI:**
1. **Bắt đầu email** với "Kính gửi: Anh/Chị {{candidateName}},"
2. **Màu chữ đen** (#000000) cho toàn bộ nội dung
3. **Bold các biến** {{}} khi render thành HTML (KHÔNG hiển thị dấu ** trong template)
4. **Bold tên công ty** khi xuất hiện trong nội dung
5. **Giữ format đơn giản** như email thông thường
6. **Sử dụng font Arial** hoặc sans-serif chuẩn
7. **Bullet points sử dụng dấu • (middle dot)** thay vì các ký hiệu khác
8. **Thụt lề bullet points** với khoảng cách phù hợp (margin-left)
9. **Line spacing tự nhiên** giữa các đoạn văn và bullet points
10. **Không sử dụng table** cho nội dung chính, chỉ cho signature
11. **KHÔNG thêm "Liên hệ" section** - kết thúc với signature table only

## 📋 **TEMPLATE STRUCTURE RULES**

### 🔄 **7 Template Types:**
1. **TEMPLATE_POLITE_REJECTION** - Thông báo không trúng tuyển
2. **TEMPLATE_INTERVIEW_INVITATION** - Mời phỏng vấn
3. **TEMPLATE_JOB_OFFER** - Mời nhận việc
4. **TEMPLATE_WELCOME** - Chào mừng nhân viên mới
5. **TEMPLATE_THANKS_AFTER_INTERVIEW** - Cảm ơn sau phỏng vấn
6. **TEMPLATE_THANKS_INTERN_APPLICANT** - Cảm ơn ứng viên thực tập
7. **TEMPLATE_THANKS_APPLICATION** - Cảm ơn đơn ứng tuyển

### 📝 **Email Structure (CHUẨN):**
```
Kính gửi: Anh/Chị {{candidateName}},

[Nội dung chính với các biến tự động bold khi render]

Chi tiết [tùy theo loại email]:
Thời gian phỏng vấn: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}
Thời gian nhận việc: {{startDate}} (chỉ TEMPLATE_JOB_OFFER và TEMPLATE_WELCOME)
Phòng ban: {{department}} (chỉ TEMPLATE_WELCOME)
...

[Danh sách yêu cầu nếu có - indented với bullet points]
   • Item 1
   • Item 2

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

[NO "Liên hệ" section - signature table sẽ được tự động thêm bởi EmailFormatConverter]
```

### 📱 **VARIABLE MAPPING RULES:**
1. **{{interviewDate}}** - Thời gian phỏng vấn (KHÔNG dùng {{startDate}} cho phỏng vấn)
2. **{{startDate}}** - Thời gian bắt đầu làm việc (chỉ dùng cho TEMPLATE_JOB_OFFER, TEMPLATE_WELCOME)
3. **{{candidateName}}** - Tên ứng viên (luôn bắt buộc)
4. **{{position}}** - Vị trí công việc
5. **{{interviewLocation}}** - Địa điểm phỏng vấn
6. **{{interviewer}}** - Người phỏng vấn
7. **{{department}}** - Phòng ban (chỉ TEMPLATE_WELCOME)
8. **{{manager}}** - Quản lý trực tiếp (chỉ TEMPLATE_WELCOME)

## 🔧 **TECHNICAL IMPLEMENTATION**

### 📁 **Files cần quan tâm:**
- `HR_Email_Templates_KTT.md` - Template master file
- `UPDATE-ALL-TEMPLATES.sql` - Database update script
- `src/utils/emailFormatConverter.ts` - HTML conversion logic

### 💻 **EmailFormatConverter Rules:**
```typescript
// ✅ ĐÚNG:
html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
return `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000;">${html}</div>`;

// ❌ SAI:
html = html.replace(/^(\*\*THƯ [^*]+\*\*)/, '<h1>$1</h1>'); // KHÔNG thêm title
html = `<div style="background: yellow;">...`; // KHÔNG màu nền
```

### 🎨 **CSS Styling Rules:**
```css
/* ✅ ĐƯỢC PHÉP: */
font-family: Arial, sans-serif;
font-size: 14px;
line-height: 1.6;
color: #000000;
font-weight: bold; /* cho <strong> */
margin-bottom: 10px; /* cho spacing giữa paragraphs */
margin-left: 20px; /* cho bullet points */

/* ❌ KHÔNG ĐƯỢC: */
background-color: anything;
border: anything;
text-align: center; /* trừ signature */
font-size > 16px;
```

### 📋 **Bullet Points Formatting Rules:**
```css
/* ✅ ĐÚNG cho bullet points: */
ul {
    margin-left: 20px;
    padding-left: 0;
    list-style-type: disc; /* hoặc • */
}

li {
    margin-bottom: 5px;
    line-height: 1.4;
}

/* ❌ SAI: */
list-style-type: none; /* không bỏ bullet */
text-indent: /* không dùng text-indent */
```

### 🔤 **Text Formatting Rules:**
```css
/* ✅ Spacing giữa các phần: */
p {
    margin-bottom: 10px;
    margin-top: 0;
}

/* ✅ Cho phần "Chi tiết:" */
.details-section {
    margin-top: 15px;
    margin-bottom: 15px;
}

/* ✅ Cho phần "Trân trọng," */
.closing-section {
    margin-top: 20px;
}
```

## 🔐 **SIGNATURE RULES**

### 📧 **Signature Format (CHUẨN):**
```html
<table style="margin-top: 20px; width: 100%;">
  <tr>
    <td style="vertical-align: top; width: 80px; padding-right: 15px;">
      <img src="/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png" alt="Kiên Thành Tín Logo" style="width: 80px;">
    </td>
    <td style="vertical-align: top;">
      <div style="font-size: 12px; line-height: 1.4; color: #000;">
        <strong>Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>
        Di động: <strong>0919 534 349</strong><br>
        Email: <a href="mailto:nhansu@kienthanhtin.com">nhansu@kienthanhtin.com</a><br>
        Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br>
        <hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;">
        <strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>
        Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>
        Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135
      </div>
    </td>
  </tr>
</table>
```

## 🚨 **TESTING CHECKLIST**

### ✅ **Trước khi deploy, kiểm tra:**
1. [ ] Email bắt đầu với "Kính gửi" (KHÔNG có title)
2. [ ] Toàn bộ text màu đen
3. [ ] Các biến {{}} được bold
4. [ ] Tên công ty được bold
5. [ ] Signature có logo bên trái
6. [ ] Không có emoji
7. [ ] Không có background màu
8. [ ] Font Arial/sans-serif
9. [ ] Bullet points được indent đúng với dấu •
10. [ ] Link email clickable
11. [ ] Line spacing tự nhiên giữa các đoạn
12. [ ] Không sử dụng table cho nội dung chính
13. [ ] HTML output trông giống email thông thường

### 🔍 **Test Commands:**
```bash
# Test email format
npm run dev
# Vào /test-email
# Gửi thử 1 email với mỗi template

# Check HTML output
console.log(EmailFormatConverter.plaintextToHtml(template));
```

## 📞 **CONTACT INFO**

### 🏢 **Company Details:**
- **Tên công ty:** CÔNG TY TNHH KIÊN THÀNH TÍN
- **Email:** nhansu@kienthanhtin.com
- **Phone:** 0919 534 349
- **Website:** www.kienthanhtin.com
- **Logo:** `/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png`

### 👤 **HR Contact:**
- **Tên:** Trần Thùy Ngọc
- **Chức vụ:** Nhân viên Nhân sự hành chính
- **Di động:** 0919 534 349

## 🔄 **VERSION CONTROL**

### 📝 **Khi thay đổi templates:**
1. **Update** `HR_Email_Templates_KTT.md`
2. **Update** `UPDATE-ALL-TEMPLATES.sql`
3. **Test** thoroughly
4. **Deploy** production database script

### 🎯 **Commit Message Format:**
```
🎨 FIX: Email template [issue description]
✨ ADD: New email template feature
🗑️ REMOVE: Unwanted email formatting
```

---

## ⚠️ **QUAN TRỌNG:**
**KHÔNG BAO GIỜ tự ý thay đổi email format mà không thông báo. Mọi thay đổi phải tuân thủ các quy tắc trên.**

---
*Tài liệu này được tạo để đảm bảo tính nhất quán trong email templates của Kiên Thành Tín.*