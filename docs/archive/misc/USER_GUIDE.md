# 📚 Hướng Dẫn Sử Dụng Email Automation System

## 🎯 Mục Đích

Hướng dẫn này giúp người dùng sử dụng hệ thống email automation để:
- Gửi email theo template một cách tự động
- Tạo nội dung email từ AI share links (ChatGPT, Google Docs...)
- Chuyển đổi giữa n8n workflow và gửi trực tiếp
- Lập lịch gửi email và theo dõi kết quả

## 🚀 Bắt Đầu Nhanh

### Bước 1: Truy Cập Smart Email Composer
1. Đăng nhập vào hệ thống
2. Vào menu **Email Management** 
3. Chọn **Smart Email Composer**

### Bước 2: Chọn Template
1. Trong tab **📝 Template Selection**:
   - Chọn template từ dropdown (VD: "Interview Invitation", "Job Offer"...)
   - Hệ thống sẽ tự động load nội dung template

### Bước 3: Điền Thông Tin
1. **Template Variables**: Điền các thông tin bắt buộc:
   - Tên ứng viên
   - Vị trí ứng tuyển  
   - Ngày phỏng vấn
   - Thông tin công ty (đã có sẵn)

2. **Recipients**: Thêm email người nhận:
   - Nhập email vào ô input
   - Nhấn Enter hoặc nút "Thêm"
   - Có thể thêm nhiều email

### Bước 4: Gửi Email
1. **Gửi ngay**: Nhấn nút **📤 Send Email**
2. **Lập lịch**: 
   - Bật toggle "Schedule Send"
   - Chọn ngày và giờ gửi
   - Nhấn **📅 Schedule Email**

## 🤖 Sử Dụng AI Generation

### Tạo Nội Dung Từ ChatGPT Share Link

1. **Chuẩn bị Share Link**:
   - Vào ChatGPT conversation bạn muốn sử dụng
   - Nhấn nút Share → Copy link
   - Link sẽ có dạng: `https://chatgpt.com/share/abc123...`

2. **Trong Smart Email Composer**:
   - Chuyển sang tab **🤖 AI Generation**
   - Dán link ChatGPT vào ô "AI Share Links"
   - Nhấn Enter để thêm

3. **Cấu Hình AI**:
   ```
   Tone: Professional (Chuyên nghiệp)
   Language: Vietnamese  
   Email Type: Interview Invitation
   ```

4. **Generate Content**:
   - Nhấn **🎯 Generate with AI**
   - Đợi AI xử lý (20-30 giây)
   - Content sẽ được tự động điền vào form

### Các Platform Được Hỗ Trợ:
- ✅ **ChatGPT**: `https://chatgpt.com/share/...`
- ✅ **Google Docs**: `https://docs.google.com/document/...`  
- ✅ **Notion**: `https://notion.so/...`
- ✅ **GitHub Gist**: `https://gist.github.com/...`
- ✅ **Pastebin**: `https://pastebin.com/...`

## ⚙️ Cấu Hình Gửi Email

### Chuyển Đổi Phương Thức Gửi

**Trong phần Sending Configuration:**

#### Option 1: Gửi qua N8n Workflow
```
☑️ Send via N8n Flow: ON
☐ Send via Supabase: OFF
```
- Email sẽ được gửi qua n8n workflow đã setup
- Phù hợp cho các luồng phức tạp, có logic business

#### Option 2: Gửi Trực Tiếp qua Supabase  
```
☐ Send via N8n Flow: OFF
☑️ Send via Supabase: ON
```
- Gửi trực tiếp qua Supabase Email
- Nhanh hơn, đơn giản hơn

#### Option 3: Gửi Cả Hai (Backup)
```
☑️ Send via N8n Flow: ON
☑️ Send via Supabase: ON  
```
- Gửi qua n8n trước, nếu fail thì fallback sang Supabase
- Đảm bảo email luôn được gửi thành công

### Test N8n Webhook
1. Trong **Sending Configuration**
2. Nhập URL webhook n8n
3. Nhấn **🧪 Test Webhook**
4. Kiểm tra kết quả:
   - ✅ **Success**: Webhook hoạt động tốt
   - ❌ **Failed**: Kiểm tra lại URL hoặc n8n instance

## 📄 Xử Lý Share Link Thành Document

### Sử dụng ShareLink Processor

1. **Truy Cập**: Menu → **Document Tools** → **ShareLink Processor**

2. **Nhập URL**: 
   - Paste link ChatGPT, Google Docs, Notion...
   - VD: `https://chatgpt.com/share/conversation-id`

3. **Chọn Format Output**:
   - ☑️ **Markdown**: File .md (text thuần)
   - ☑️ **Word Document**: File .docx  
   - ☑️ **PDF**: File .pdf

4. **Generate Documents**:
   - Nhấn **📥 Generate Documents**
   - Đợi xử lý (30-60 giây)
   - Download các file được tạo

### Use Cases:
- **Meeting Notes**: ChatGPT conversation → Word document
- **Research Summary**: Notion page → PDF report
- **Code Documentation**: GitHub Gist → Markdown file
- **Project Brief**: Google Docs → Multiple formats

## 📊 Theo Dõi & Quản Lý

### Email Queue Status

**Trong Dashboard:**
- **Pending**: Email đang chờ được gửi
- **Processing**: Email đang được xử lý  
- **Sent**: Email đã gửi thành công
- **Failed**: Email gửi thất bại

### Email History
```sql
-- Xem lịch sử gửi email
Email Logs Table:
├── Template Used: Interview Invitation  
├── Sent Via: N8n Flow
├── Recipients: 3 people
├── AI Generated: Yes
├── Sent At: 2024-08-27 14:30:00
└── Status: Success
```

## 🛠️ Troubleshooting

### Lỗi Thường Gặp

#### 1. "N8n webhook không phản hồi"
**Nguyên nhân**: 
- N8n instance offline
- URL webhook sai
- Network issue

**Giải pháp**:
1. Kiểm tra n8n instance có đang chạy
2. Test webhook trong cài đặt
3. Chuyển sang "Send via Supabase" tạm thời

#### 2. "AI generation failed"  
**Nguyên nhân**:
- Share link không hợp lệ  
- AI API key hết quota
- Link private/không accessible

**Giải pháp**:
1. Kiểm tra link có public không
2. Thử copy lại share link
3. Liên hệ admin nếu vấn đề API key

#### 3. "Template variables missing"
**Nguyên nhân**: 
- Chưa điền đủ thông tin bắt buộc
- Template không load được

**Giải pháp**:
1. Kiểm tra các field có dấu * (bắt buộc)
2. Refresh page và chọn lại template
3. Liên hệ admin nếu template bị lỗi

#### 4. "Email not delivered"
**Debug Steps**:
1. Kiểm tra Email Queue Status
2. Xem Email Logs để biết lý do
3. Thử gửi lại với phương thức khác (n8n ↔ Supabase)
4. Kiểm tra email có bị spam filter không

### Kiểm Tra Hệ Thống

#### Health Check List:
```
☑️ Database connection: OK
☑️ N8n webhook test: OK  
☑️ AI API availability: OK
☑️ Email service status: OK
☑️ Template loading: OK
```

## 📈 Tips & Best Practices

### 1. Template Usage
- **Đặt tên rõ ràng**: "Interview_Frontend_Developer" thay vì "Template1"
- **Sử dụng variables**: Thay vì hardcode, dùng `{{candidateName}}`
- **Test trước**: Luôn preview email trước khi gửi

### 2. AI Content Generation
- **Share links rõ ràng**: Conversation phải có đủ context
- **Tone phù hợp**: Chọn tone phù hợp với loại email
- **Review content**: Luôn kiểm tra và edit nội dung AI tạo

### 3. Email Delivery  
- **Timing**: Tránh gửi email vào cuối tuần hoặc muộn tối
- **Subject line**: Rõ ràng, không spam trigger words
- **Recipients**: Kiểm tra email format trước khi gửi

### 4. Bulk Operations
- **Batch size**: Không gửi quá 50 emails cùng lúc
- **Staggered sending**: Dùng scheduling để spread emails
- **Monitor queue**: Theo dõi queue để tránh bottle neck

## 🔒 Security & Compliance

### Data Protection
- **Email content**: Được mã hóa khi lưu trữ
- **Personal data**: Tuân thủ GDPR/Privacy laws  
- **Access control**: Chỉ authorized users mới access được

### Audit Trail  
- Mọi email gửi đều được log
- Track changes in configuration  
- User actions được audit

## 📞 Hỗ Trợ

### Liên Hệ
- **Technical Support**: it-support@kienthanhtin.com
- **User Training**: hr@kienthanhtin.com  
- **System Admin**: admin@kienthanhtin.com

### Documentation Links
- [Technical Documentation](./EMAIL_AUTOMATION_SYSTEM.md)
- [UI-Database Mapping](./UI_SUPABASE_MAPPING.md)
- [API Documentation](./API_REFERENCE.md)

---

**🎉 Chúc bạn sử dụng hiệu quả hệ thống Email Automation!**