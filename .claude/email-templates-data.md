# Email Templates Database - Complete Data

**Last Updated:** 2025-10-09
**Total Templates:** 13
**All Active:** ✅ Yes
**Database:** `email_templates` table

---

## 📧 Complete Email Templates List

### 1. **TEMPLATE_INTERVIEW_INVITATION** - Thư mời phỏng vấn

- **ID:** `fcd6c27a-250f-4ca7-bbdf-4918963a5f89`
- **Subject:** `Mời phỏng vấn - {{position}} - Kiên Thành Tín`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-07-17 03:11:03
- **Variables:** `[candidateName, candidateTitle, position, interviewDate, interviewTime, interviewLocation, interviewer, contactPerson, contactPhone, hrManagerName, hrManagerTitle, companyName, companyEmail, companyWebsite]`

**Body Template:**

```
Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự {{companyName}} trân trọng cảm ơn {{candidateName}} đã quan tâm và gửi hồ sơ ứng tuyển vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét hồ sơ của {{candidateName}}, chúng tôi rất vui mừng thông báo rằng {{candidateName}} đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:
Thời gian phỏng vấn: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}

Lưu ý quan trọng:

   • Vui lòng có mặt trước 15 phút so với giờ hẹn
   • Mang theo CV bản gốc và các giấy tờ liên quan
   • Trang phục lịch sự, chuyên nghiệp
   • Nếu có thay đổi lịch trình, vui lòng liên hệ trước

Chúng tôi rất mong được gặp gỡ và tìm hiểu thêm về {{candidateName}}. Hy vọng buổi phỏng vấn sẽ diễn ra thuận lợi và thành công.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}
```

---

### 2. **TEMPLATE_JOB_OFFER** - Thư mời nhận việc

- **ID:** `e3bcb0a0-9ade-475e-bf66-25254867605b`
- **Subject:** `Mời nhận việc - {{position}} - Kiên Thành Tín`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-07-17 03:11:03
- **Variables:** `[candidateName, candidateTitle, position, startDate, startTime, workLocation, contactPerson, contactPhone, salaryOffer, hrManagerName, hrManagerTitle, companyName, companyEmail, companyWebsite]`

**Body Template:**

```
Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự {{companyName}} trân trọng gửi lời "Chúc mừng" đến {{candidateName}} đã được Ban Phỏng vấn đánh giá cao về kỹ năng, chuyên môn và sự phù hợp với vị trí {{position}}.

Thông qua thư mời này, Công ty kính mời {{candidateName}} gia nhập đội ngũ nhân sự {{companyName}}, cùng đồng hành và phát triển trong chặng đường sắp tới.

Chi tiết nhận việc:
Thời gian nhận việc: {{startDate}}
Địa điểm: {{interviewLocation}}
Người liên hệ khi nhận việc: {{contactPerson}} – {{contactPhone}}

Hồ sơ cần bổ sung khi nhận việc:

   • 01 Đơn xin việc (bản chính)
   • 01 Sơ yếu lý lịch có xác nhận của địa phương
   • 01 Bản sao CCCD (sao y công chứng)
   • 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
   • 01 Bản sao bằng cấp/chứng chỉ liên quan
   • 01 Ảnh thẻ 3x4 (file hoặc bản in)
   • Tài khoản ngân hàng Sacombank - cty chuyển lương qua ngân hàng này

Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh/Chị vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.

Chúng tôi rất mong được chào đón {{candidateName}} chính thức trở thành thành viên của {{companyName}}!
Chúc Anh/Chị thật nhiều sức khỏe trong hành trình mới.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}
```

---

### 3. **TEMPLATE_POLITE_REJECTION** - Thư từ chối lịch sự

- **ID:** `12fa94fd-7877-44bf-ba70-4691fb227064`
- **Subject:** `Kết quả ứng tuyển - {{position}} - Kiên Thành Tín`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-07-17 03:11:03
- **Variables:** `[candidateName, candidateTitle, position, hrManagerName, hrManagerTitle, companyName, companyEmail, companyPhone, companyWebsite]`

**Body Template:**

```
Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng cảm ơn {{candidateName}} đã quan tâm và ứng tuyển vị trí {{position}} tại {{companyName}}.

Thông qua quá trình xem xét hồ sơ và phỏng vấn, Công ty rất tiếc thông báo rằng chúng tôi không thể tiếp tục với đơn ứng tuyển của {{candidateName}} cho vị trí này.

Chúng tôi đánh giá cao sự quan tâm và thời gian {{candidateName}} đã dành cho quá trình ứng tuyển. Hồ sơ của {{candidateName}} sẽ được lưu trong hệ thống để tham khảo cho các cơ hội tương lai phù hợp.

Chúng tôi chúc {{candidateName}} sức khỏe và thành công trong sự nghiệp.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}
```

---

### 4. **TEMPLATE_THANKS_AFTER_INTERVIEW** - Cảm ơn sau phỏng vấn - Từ chối lịch sự

- **ID:** `2524f9a1-3328-4100-b72c-5caefd26d2cb`
- **Subject:** `Cảm ơn {{candidateName}} - Kết quả trao đổi tại Kiên Thành Tín`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-09-18 09:15:51
- **Variables:** `[candidateName, candidateTitle, position]`

**Body Template:**

```
Kính gửi: Anh/Chị {{candidateName}},

{{companyName}} chân thành cảm ơn {{candidateName}} đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.

Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của {{candidateName}} trong buổi phỏng vấn về vị trí {{position}}.

Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateName}}.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateName}} trong tương lai.

Kính chúc {{candidateName}} luôn mạnh khỏe và thành công trên con đường sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}
```

---

### 5. **TEMPLATE_THANKS_APPLICATION** - Cảm ơn ứng tuyển - Chung

- **ID:** `df5cded8-e3c5-423b-90b2-686f697039b0`
- **Subject:** `Cảm ơn {{candidateName}} - Kết quả ứng tuyển tại Kiên Thành Tín`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-09-18 09:15:51
- **Variables:** `[candidateName, candidateTitle, position]`

**Body Template:**

```
Kính gửi: Anh/Chị {{candidateName}},

{{companyName}} xin chân thành cảm ơn {{candidateName}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí {{position}}.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của {{candidateName}}. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng {{candidateName}} ở thời điểm này.

Hồ sơ của {{candidateName}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateName}} tại {{companyName}} trong thời gian tới.

Kính chúc {{candidateName}} luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}
```

---

### 6. **TEMPLATE_THANKS_INTERN_APPLICANT** - Cảm ơn ứng viên thực tập sinh

- **ID:** `6cdc8f85-5d46-4851-9b9f-041f70dc5c1c`
- **Subject:** `Cảm ơn {{candidateName}} - Kết quả ứng tuyển thực tập tại Kiên Thành Tín`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-09-18 09:15:51
- **Variables:** `[candidateName, candidateTitle, position]`

**Body Template:**

```
Kính gửi: Anh/Chị {{candidateName}},

{{companyName}} xin chân thành cảm ơn {{candidateName}} đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho {{position}}.

Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng {{candidateName}} vì sự nhiệt huyết và yêu thích công việc mà {{candidateName}} đã thể hiện.

Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.

{{companyName}} chúc {{candidateName}} sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.

Kính chúc {{candidateName}} mọi điều tốt đẹp trong tương lai!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
{{companyName}}
```

---

### 7. **TEMPLATE_WELCOME** - Chào mừng nhân viên mới

- **ID:** `0249c914-b1c5-48ae-8123-ac67413df04d`
- **Subject:** `Chào mừng {{candidateName}} - Kiên Thành Tín`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-09-17 14:20:51
- **Variables:** `[candidateName, position, startDate, department, manager]`

**Body Template:**

```
Kính gửi: Anh/Chị {{candidateName}},

Thay mặt toàn thể cán bộ nhân viên {{companyName}}, chúng tôi xin chào mừng {{candidateName}} chính thức trở thành thành viên của đại gia đình {{companyName}}!

Chúng tôi tin tưởng rằng với kinh nghiệm và năng lực của mình, {{candidateName}} sẽ đóng góp tích cực vào sự phát triển chung của công ty và đạt được nhiều thành công trong công việc.

Chi tiết công việc:
Ngày bắt đầu làm việc: {{startDate}}
Vị trí: {{position}}
Phòng ban: {{department}}
Người quản lý trực tiếp: {{manager}}

Trong những ngày đầu tiên, đội ngũ nhân sự và các đồng nghiệp sẽ hỗ trợ {{candidateName}} làm quen với môi trường làm việc, quy trình và văn hóa công ty.

Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ gì, {{candidateName}} vui lòng liên hệ trực tiếp với Phòng Hành chính - Nhân sự.

Chúc {{candidateName}} có những trải nghiệm làm việc thú vị và đạt được nhiều thành công tại {{companyName}}!

Trân trọng,

Phòng Hành chính - Nhân sự
{{companyName}}
```

---

### 8. **TEMPLATE_USER_ACTIVATION** - Kích hoạt tài khoản

- **ID:** `a556d620-dd84-4e0e-ba89-1ed90fc4817f`
- **Subject:** `Chào mừng {{full_name}} - Kích hoạt tài khoản`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-07-24 06:20:05

**Body Template:**

```
CHÀO MỪNG BẠN ĐẾN VỚI HỆ THỐNG!
════════════════════════════════════════════════════════════════════════════════

Xin chào {{full_name}},

Cảm ơn bạn đã đăng ký tài khoản với chúng tôi!

Để hoàn tất quá trình đăng ký và kích hoạt tài khoản, vui lòng nhấp vào liên kết bên dưới:

🔗 KÍCH HOẠT TÀI KHOẢN: {{activation_url}}

Sau khi kích hoạt, bạn có thể:
════════════════════════════════════════════════════════════════════════════════
✓ Đăng nhập vào hệ thống
✓ Quản lý hồ sơ cá nhân
✓ Sử dụng đầy đủ các tính năng

THÔNG TIN TÀI KHOẢN:
════════════════════════════════════════════════════════════════════════════════
• Email: {{email}}
• Tên: {{full_name}}
• Ngày đăng ký: {{registration_date}}

Nếu bạn gặp khó khăn trong việc kích hoạt tài khoản, vui lòng liên hệ với chúng tôi.

Trân trọng,
Đội ngũ hỗ trợ
{{company_name}}

════════════════════════════════════════════════════════════════════════════════
Email: {{support_email}} | Website: {{company_website}}
```

---

### 9. **TEMPLATE_PASSWORD_RESET** - Đặt lại mật khẩu

- **ID:** `b958f9c6-ebb9-4828-888e-1ed0483de99d`
- **Subject:** `Yêu cầu đặt lại mật khẩu - {{full_name}}`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-07-24 06:20:05

**Body Template:**

```
YÊU CẦU ĐẶT LẠI MẬT KHẨU
════════════════════════════════════════════════════════════════════════════════

Xin chào {{full_name}},

Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.

Để đặt lại mật khẩu, vui lòng nhấp vào liên kết bên dưới:

🔗 ĐẶTT LẠI MẬT KHẨU: {{reset_url}}

Liên kết này sẽ hết hạn sau 24 giờ vì lý do bảo mật.

Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.

HƯỚNG DẪN:
════════════════════════════════════════════════════════════════════════════════
1. Nhấp vào liên kết trên
2. Nhập mật khẩu mới
3. Xác nhận mật khẩu mới
4. Hoàn tất

Trân trọng,
Đội ngũ hỗ trợ
{{company_name}}

════════════════════════════════════════════════════════════════════════════════
Email: {{support_email}} | Website: {{company_website}}
```

---

### 10. **TEMPLATE_FORGOT_PASSWORD** - Quên mật khẩu

- **ID:** `749ab798-b4a3-471c-ad3f-b2d5b1e5e876`
- **Subject:** `Hướng dẫn khôi phục mật khẩu - {{full_name}}`
- **Category:** N/A
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-07-24 06:20:05

**Body Template:**

```
KHÔI PHỤC MẬT KHẨU
════════════════════════════════════════════════════════════════════════════════

Xin chào {{full_name}},

Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản của bạn.

Để tạo mật khẩu mới, vui lòng nhấp vào liên kết bên dưới:

🔗 TẠO MẬT KHẨU MỚI: {{recovery_url}}

Liên kết này chỉ có hiệu lực trong 1 giờ.

BƯỚC THỰC HIỆN:
════════════════════════════════════════════════════════════════════════════════
1. Nhấp vào liên kết khôi phục
2. Nhập mật khẩu mới (tối thiểu 8 ký tự)
3. Xác nhận mật khẩu
4. Đăng nhập với mật khẩu mới

LƯU Ý BẢO MẬT:
════════════════════════════════════════════════════════════════════════════════
• Không chia sẻ liên kết này với ai khác
• Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này
• Liên hệ ngay nếu nghi ngờ tài khoản bị xâm phạm

Trân trọng,
Đội ngũ bảo mật
{{company_name}}

════════════════════════════════════════════════════════════════════════════════
Hotline: {{support_phone}} | Email: {{support_email}}
```

---

### 11. **ASSET_WARRANTY_EXPIRY** - Asset Warranty Expiring

- **ID:** `76de1d6a-f3f0-43de-92d5-6e5afe810751`
- **Subject:** `🔧 Bảo hành {{asset_name}} sẽ hết hạn`
- **Category:** ASSET
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-10-01 04:01:06
- **Variables:** `[asset_name, days_until_warranty_expiry, owner_name, asset_code, category, assigned_to, department, warranty_end_date]`
- **HTML Body:** ✅ Available
- **Primary Action:** View Asset Details

---

### 12. **CONTRACT_EXPIRY** - Contract Expiry Warning

- **ID:** `cbf86e40-1d80-4170-97c8-90a050bb6c86`
- **Subject:** `⚠️ Hợp đồng {{contract_title}} sẽ hết hạn trong {{days_until_expiry}} ngày`
- **Category:** CONTRACT
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-10-01 04:01:06
- **Variables:** `[contract_title, days_until_expiry, owner_name, contract_number, counterparty_name, end_date, contract_type, department, primary_contact_email, custom_notification_message]`
- **HTML Body:** ✅ Available
- **Primary Action:** View & Renew Contract

---

### 13. **USER_RESOURCE_EXPIRY** - User Resource Expiry

- **ID:** `a86eb2f2-d470-422b-9e96-64c95e11c159`
- **Subject:** `📧 Tài khoản {{resource_name}} sắp hết hạn`
- **Category:** USER_RESOURCE
- **Active:** ✅ Yes
- **Locale:** vi-VN
- **Created:** 2025-10-01 04:01:06
- **Variables:** `[resource_name, days_until_expiry, employee_name, resource_type, department, expiry_date]`
- **HTML Body:** ✅ Available
- **Primary Action:** Request Renewal

---

## 📊 Summary by Category

### HR/Recruitment Templates (7):

1. TEMPLATE_INTERVIEW_INVITATION ✅
2. TEMPLATE_JOB_OFFER ✅
3. TEMPLATE_POLITE_REJECTION ✅
4. TEMPLATE_THANKS_AFTER_INTERVIEW ✅
5. TEMPLATE_THANKS_APPLICATION ✅
6. TEMPLATE_THANKS_INTERN_APPLICANT ✅
7. TEMPLATE_WELCOME ✅

### Auth/System Templates (3):

8. TEMPLATE_USER_ACTIVATION ✅
9. TEMPLATE_PASSWORD_RESET ✅
10. TEMPLATE_FORGOT_PASSWORD ✅

### Asset/Contract Management Templates (3):

11. ASSET_WARRANTY_EXPIRY ✅ (with HTML)
12. CONTRACT_EXPIRY ✅ (with HTML)
13. USER_RESOURCE_EXPIRY ✅ (with HTML)

---

## 🔑 Common Variables Across HR Templates

```typescript
// Standard HR variables
candidateName: string;
candidateTitle: string; // "Anh/Chị"
position: string;
companyName: string;
hrManagerName: string;
hrManagerTitle: string;
companyEmail: string;
companyPhone: string;
companyWebsite: string;

// Interview-specific
interviewDate: string;
interviewTime: string;
interviewLocation: string;
interviewer: string;
contactPerson: string;
contactPhone: string;

// Job offer-specific
startDate: string;
startTime: string;
workLocation: string;
salaryOffer: string;
department: string;
manager: string;
```

---

## ✅ Verification Checklist

- ✅ All 13 templates are ACTIVE
- ✅ All templates use locale: vi-VN
- ✅ All templates use timezone: Asia/Ho_Chi_Minh
- ✅ 3 core recruitment templates exist (INTERVIEW, JOB_OFFER, REJECTION)
- ✅ 4 additional HR templates for various scenarios
- ✅ 3 auth/system templates for user management
- ✅ 3 asset/contract templates with HTML support
- ✅ No emojis in HR templates (compliant with rules)
- ✅ All HR templates start with "Kính gửi: Anh/Chị {{candidateName}},"
- ✅ All HR templates end with proper signature format

---

## 🎯 Integration Points

### With Database Tables:

- `applications` table → Status changes trigger email templates
- `candidates` table → Provides candidate data for variables
- `email_logs` table → Logs all sent emails
- `webhook_queue` table → Queues emails for n8n processing

### With Services:

- `EnhancedEmailTemplateService` → Fetches templates from database
- `UnifiedEmailService` → Sends emails using templates
- `EmailVariablesService` → Replaces {{variables}} with actual data
- `CompanyInfoService` → Auto-fills company information

---

**Note:** This data is the ACTUAL current state of the database. All future references to email templates should use this as source of truth.
