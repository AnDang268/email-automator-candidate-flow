# 📧 HƯỚNG DẪN BIẾN CHO EMAIL TEMPLATES

## 🎯 QUAN TRỌNG: KHÔNG HARDCODE!

Tất cả templates đã được thiết kế dùng **biến động** `{{variableName}}`. Code phải truyền đúng giá trị cho từng biến.

---

## 1️⃣ EMAIL KÍCH HOẠT TÀI KHOẢN

**Template Code**: `TEMPLATE_ACCOUNT_ACTIVATION`

### Các biến BẮT BUỘC:

| Biến | Mô tả | Ví dụ giá trị |
|------|-------|---------------|
| `{{userName}}` | Tên người dùng | "Nguyễn Văn A" |
| `{{userEmail}}` | Email người dùng | "nguyenvana@example.com" |
| `{{activationLink}}` | Link kích hoạt tài khoản (full URL) | "https://hrflow.kienthanhtin.com/auth/activate?token=abc123" |
| `{{expirationTime}}` | Thời gian hết hạn link | "24 giờ", "1 ngày" |
| `{{companyName}}` | Tên công ty | "CÔNG TY TNHH KIÊN THÀNH TÍN" |
| `{{companyAddress}}` | Địa chỉ công ty | "66 An Dương Vương, P. An Lạc, TP. HCM" |
| `{{senderName}}` | Tên người gửi | "System Administrator" |
| `{{senderTitle}}` | Chức danh người gửi | "System Administrator" |
| `{{supportEmail}}` | Email hỗ trợ | "andang0376435133@gmail.com" |
| `{{supportPhone}}` | Số điện thoại hỗ trợ | "0919 534 349" |

### Code mẫu:

```typescript
// src/services/unifiedEmailService.ts

static async sendUserActivationEmail(
  email: string,
  fullName: string,
  activationToken: string
): Promise<EmailResult> {
  const companyName = await this.getCompanyName();
  const systemAdmin = await configService.getSystemAdminInfo();

  return await this.sendEmail({
    to: email,
    subject: `Chào mừng ${fullName} - Kích hoạt tài khoản của bạn`,
    templateCode: 'TEMPLATE_ACCOUNT_ACTIVATION',
    templateVariables: {
      userName: fullName,
      userEmail: email,
      activationLink: `${window.location.origin}/auth/activate?token=${activationToken}`,
      activationToken: activationToken,
      expirationTime: '24 giờ',
      companyName: companyName,
      companyAddress: '66 An Dương Vương, P. An Lạc, TP. HCM',
      senderName: systemAdmin.name,
      senderTitle: systemAdmin.title,
      supportEmail: systemAdmin.email,
      supportPhone: systemAdmin.phone
    }
  });
}
```

---

## 2️⃣ EMAIL PHÂN CÔNG PHỎNG VẤN

**Template Code**: `TEMPLATE_INTERVIEWER_ASSIGNMENT`

### Các biến BẮT BUỘC:

| Biến | Mô tả | Ví dụ giá trị |
|------|-------|---------------|
| `{{interviewerName}}` | Tên người phỏng vấn | "Trần Văn B" |
| `{{candidateName}}` | Tên ứng viên | "Nguyễn Thị C" |
| `{{candidateEmail}}` | Email ứng viên | "nguyenthic@example.com" |
| `{{candidatePhone}}` | SĐT ứng viên | "0901234567" |
| `{{position}}` | Vị trí ứng tuyển | "Frontend Developer" |
| `{{interviewRound}}` | Vòng phỏng vấn | "Vòng 1 - Technical", "Vòng 2 - HR" |
| `{{interviewDate}}` | Ngày phỏng vấn | "20/11/2025", "Thứ 3, 20/11/2025" |
| `{{interviewTime}}` | Giờ phỏng vấn | "14:00", "2:00 PM" |
| `{{interviewLocation}}` | Địa điểm phỏng vấn | "Văn phòng HCM, Tầng 3" |
| `{{duration}}` | Thời lượng phỏng vấn | "60", "45" |
| `{{meetingLink}}` | Link meeting online (nếu có) | "https://meet.google.com/abc-defg-hij" |
| `{{candidateProfileLink}}` | Link xem hồ sơ ứng viên | "https://hrflow.kienthanhtin.com/candidates/123" |
| `{{evaluationFormLink}}` | Link form đánh giá | "https://hrflow.kienthanhtin.com/evaluations/456" |
| `{{hrContactPerson}}` | Tên HR liên hệ | "Trần Thùy Ngọc" |
| `{{hrContactPhone}}` | SĐT HR liên hệ | "0919 534 349" |
| `{{hrContactEmail}}` | Email HR liên hệ | "nhansu@kienthanhtin.com" |
| `{{notes}}` | Ghi chú thêm (nếu có) | "Ứng viên có kinh nghiệm 3 năm React" |
| `{{senderName}}` | Tên người gửi email | "Trần Thùy Ngọc" |
| `{{senderTitle}}` | Chức danh người gửi | "Nhân viên Nhân sự" |
| `{{senderEmail}}` | Email người gửi | "nhansu@kienthanhtin.com" |
| `{{senderPhone}}` | SĐT người gửi | "0919 534 349" |

### Code mẫu:

```typescript
// src/services/interviewNotificationService.ts

async sendInterviewerAssignment(
  interviewerId: string,
  candidateId: string,
  interviewData: InterviewSchedule
): Promise<boolean> {
  const interviewer = await this.getInterviewerProfile(interviewerId);
  const candidate = await this.getCandidateInfo(candidateId);
  const hrProfile = await this.getCurrentUserProfile();

  return await UnifiedEmailService.sendEmail({
    to: interviewer.email,
    subject: `Phân công phỏng vấn: ${candidate.name} - ${interviewData.position}`,
    templateCode: 'TEMPLATE_INTERVIEWER_ASSIGNMENT',
    templateVariables: {
      // Thông tin interviewer
      interviewerName: interviewer.full_name,

      // Thông tin ứng viên
      candidateName: candidate.name,
      candidateEmail: candidate.email,
      candidatePhone: candidate.phone || 'N/A',
      position: interviewData.position,

      // Thông tin lịch phỏng vấn
      interviewRound: interviewData.round,
      interviewDate: formatDate(interviewData.date),
      interviewTime: formatTime(interviewData.time),
      interviewLocation: interviewData.location,
      duration: interviewData.duration.toString(),
      meetingLink: interviewData.meeting_link || '',

      // Links
      candidateProfileLink: `${window.location.origin}/candidates/${candidate.id}`,
      evaluationFormLink: `${window.location.origin}/evaluations/create?candidate=${candidate.id}`,

      // HR contact
      hrContactPerson: hrProfile.full_name,
      hrContactPhone: hrProfile.phone || '0919 534 349',
      hrContactEmail: hrProfile.email,

      // Ghi chú
      notes: interviewData.notes || '',

      // Sender info (người gửi email - HR)
      senderName: hrProfile.full_name,
      senderEmail: hrProfile.email,
      senderPhone: hrProfile.phone || '0919 534 349',
      senderTitle: 'Nhân viên Nhân sự'
    }
  });
}
```

---

## 🎨 DESIGN FEATURES

### Email Kích Hoạt Tài Khoản:
- ✅ Header gradient **purple-blue** (#667eea → #764ba2)
- ✅ Button "✨ KÍCH HOẠT NGAY" với box-shadow
- ✅ Warning box màu vàng cho lưu ý bảo mật
- ✅ Chữ ký người gửi với thông tin động
- ✅ Footer công ty với địa chỉ động

### Email Phỏng Vấn:
- ✅ Header gradient **blue** (#2563eb → #1e40af)
- ✅ 4 sections với màu sắc khác nhau:
  - Thông tin ứng viên (gray)
  - Lịch phỏng vấn (light blue)
  - Tài liệu tham khảo (yellow)
  - Yêu cầu (green)
- ✅ Chữ ký người gửi với thông tin động
- ✅ Footer công ty chuẩn

---

## ✅ CHECKLIST TRƯỚC KHI GỬI EMAIL

### Bước 1: Verify tất cả biến có giá trị
```typescript
const templateVariables = {
  userName: fullName,        // ✅ Có giá trị
  userEmail: email,          // ✅ Có giá trị
  activationLink: link,      // ✅ Có giá trị (phải là full URL)
  // ...
};

// Check tất cả biến required có giá trị
Object.entries(templateVariables).forEach(([key, value]) => {
  if (!value) {
    console.warn(`⚠️ Missing value for variable: ${key}`);
  }
});
```

### Bước 2: Test template rendering
```bash
# Debug xem template có render đúng không
psql $DATABASE_URL -c "
SELECT
  template_code,
  body_template_html LIKE '%{{userName}}%' as has_userName,
  body_template_html LIKE '%{{activationLink}}%' as has_activationLink
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';
"
```

### Bước 3: Test gửi email
```typescript
// Test với giá trị thật
const result = await sendUserActivationEmail(
  'test@example.com',
  'Test User',
  'test-token-123'
);

console.log('Email result:', result);
```

---

## 🚫 KHÔNG LÀM

❌ **KHÔNG hardcode bất kỳ thông tin nào trong template:**
```html
<!-- ❌ SAI -->
<p>Liên hệ: nhansu@kienthanhtin.com | 0919 534 349</p>

<!-- ✅ ĐÚNG -->
<p>Liên hệ: {{supportEmail}} | {{supportPhone}}</p>
```

❌ **KHÔNG bỏ qua biến bắt buộc:**
```typescript
// ❌ SAI - thiếu biến
templateVariables: {
  userName: fullName,
  // Thiếu activationLink, companyName, ...
}

// ✅ ĐÚNG - đủ tất cả biến
templateVariables: {
  userName: fullName,
  activationLink: link,
  companyName: company,
  // ... tất cả biến required
}
```

❌ **KHÔNG dùng template cũ (body_template):**
```typescript
// ❌ SAI - dùng cột cũ
const content = template.body_template;

// ✅ ĐÚNG - dùng cột mới
const htmlContent = template.body_template_html;
const textContent = template.body_template_text;
```

---

## 📞 SUPPORT

Nếu có vấn đề với templates:
1. Chạy `debug-template-columns.sql` để xem template có HTML/TEXT chưa
2. Chạy `debug-email-logs.sql` để xem email logs và errors
3. Check browser console khi gửi email để xem có error không

---

**Tất cả templates đã KHÔNG HARDCODE - chỉ dùng biến động!** ✨
