# Hướng dẫn cấu hình Email Direct SMTP

## Tổng quan

Tính năng Email Configuration cho phép bạn:
- **Chuyển đổi** giữa N8N Webhook và Direct SMTP
- **Cấu hình** nhiều email provider khác nhau
- **Test** kết nối và gửi email thử nghiệm
- **Quản lý** cấu hình email tập trung

## Truy cập màn hình cấu hình

1. Đăng nhập với tài khoản Admin
2. Vào menu **Quản trị** > **Cấu hình Email**
3. Hoặc truy cập trực tiếp: `/email-config`

## Tạo cấu hình Email mới

### Bước 1: Thông tin cơ bản
- **Tên cấu hình**: Đặt tên dễ nhớ (VD: "Gmail HR", "Outlook Company")
- **Mô tả**: Ghi chú về mục đích sử dụng
- **Phương thức**: Chọn "Direct SMTP"

### Bước 2: Chọn nhà cung cấp email
Hệ thống hỗ trợ các provider phổ biến:
- **Gmail** - Miễn phí, cần App Password
- **Outlook/Hotmail** - Miễn phí, dễ cấu hình
- **Yahoo Mail** - Miễn phí, cần App Password
- **SendGrid** - Chuyên nghiệp, có API
- **Mailgun** - Chuyên nghiệp, có API
- **Custom SMTP** - Tùy chỉnh

### Bước 3: Cấu hình SMTP
Thông tin cần thiết:
- **SMTP Host**: Địa chỉ server (tự động điền khi chọn provider)
- **Port**: Cổng kết nối (thường là 587)
- **Username**: Email đăng nhập
- **Password**: Mật khẩu hoặc App Password
- **From Email**: Email gửi đi
- **From Name**: Tên hiển thị
- **TLS/SSL**: Cài đặt bảo mật

## Hướng dẫn cấu hình từng provider

### Gmail
1. **Bật 2FA**: Vào Google Account > Security > 2-Step Verification
2. **Tạo App Password**: Security > App passwords > Mail
3. **Cấu hình**:
   - Host: `smtp.gmail.com`
   - Port: `587`
   - Username: `your-email@gmail.com`
   - Password: `App Password` (16 ký tự)
   - TLS: Bật

### Outlook/Hotmail
1. **Cấu hình**:
   - Host: `smtp-mail.outlook.com`
   - Port: `587`
   - Username: `your-email@outlook.com`
   - Password: Mật khẩu email thông thường
   - TLS: Bật

### Yahoo Mail
1. **Bật 2FA**: Yahoo Account Security
2. **Tạo App Password**: Generate app password
3. **Cấu hình**:
   - Host: `smtp.mail.yahoo.com`
   - Port: `587`
   - Username: `your-email@yahoo.com`
   - Password: `App Password`
   - TLS: Bật

### SendGrid
1. **Đăng ký**: Tạo tài khoản tại sendgrid.com
2. **Tạo API Key**: Settings > API Keys
3. **Cấu hình**:
   - Host: `smtp.sendgrid.net`
   - Port: `587`
   - Username: `apikey`
   - Password: `API Key`
   - TLS: Bật

## Test và kích hoạt

### Test kết nối
1. Nhấn **"Test kết nối SMTP"** để kiểm tra
2. Xem kết quả kết nối trong thông báo

### Gửi email test
1. Nhấn **"Test"** ở cấu hình đã tạo
2. Nhập email người nhận
3. Tùy chỉnh tiêu đề và nội dung
4. Nhấn **"Gửi email test"**
5. Kiểm tra hộp thư (bao gồm spam folder)

### Kích hoạt cấu hình
1. Nhấn **"Kích hoạt"** ở cấu hình muốn sử dụng
2. Hệ thống sẽ tự động chuyển từ N8N sang Direct SMTP
3. Tất cả email mới sẽ sử dụng cấu hình này

## Chuyển đổi giữa các phương thức

### Từ N8N sang Direct SMTP
1. Tạo cấu hình Direct SMTP
2. Test thành công
3. Kích hoạt cấu hình mới
4. Hệ thống tự động chuyển đổi

### Từ Direct SMTP về N8N
1. Kích hoạt cấu hình N8N có sẵn
2. Hoặc tạo cấu hình N8N mới

## Giới hạn và Rate Limiting

### Cài đặt giới hạn
- **Email/giờ**: Tối đa email gửi trong 1 giờ
- **Email/ngày**: Tối đa email gửi trong 1 ngày

### Khuyến nghị
- **Gmail**: 100 email/ngày (miễn phí)
- **Outlook**: 300 email/ngày (miễn phí)
- **SendGrid**: 100 email/ngày (miễn phí)
- **Mailgun**: 100 email/ngày (miễn phí)

## Troubleshooting

### Lỗi thường gặp

#### "Authentication failed"
- **Gmail**: Chưa bật 2FA hoặc sai App Password
- **Yahoo**: Chưa tạo App Password
- **Outlook**: Sai username/password

#### "Connection timeout"
- Kiểm tra SMTP Host và Port
- Kiểm tra firewall/network
- Thử chuyển từ TLS sang SSL hoặc ngược lại

#### "Email không đến"
- Kiểm tra spam folder
- Verify From Email domain
- Kiểm tra reputation của IP/domain

### Debug steps
1. **Test kết nối** trước khi gửi email
2. **Kiểm tra logs** trong Email Logs table
3. **Thử email khác** để loại trừ vấn đề recipient
4. **Liên hệ provider** nếu vẫn lỗi

## Bảo mật

### Best practices
- **Sử dụng App Password** thay vì mật khẩu chính
- **Bật 2FA** cho tất cả email accounts
- **Giới hạn quyền** chỉ cho Admin
- **Monitor logs** thường xuyên
- **Rotate passwords** định kỳ

### Lưu trữ credentials
- Password được lưu trong database (sẽ encrypt trong production)
- Chỉ Admin mới xem được cấu hình
- Logs không chứa sensitive information

## Migration từ N8N

### Backup hiện tại
1. Export cấu hình N8N workflow
2. Backup email templates
3. Export email logs nếu cần

### Chuyển đổi
1. Tạo cấu hình Direct SMTP
2. Test kỹ lưỡng
3. Chuyển đổi trong giờ ít traffic
4. Monitor logs sau khi chuyển

### Rollback plan
1. Giữ cấu hình N8N
2. Có thể chuyển về bất cứ lúc nào
3. Không mất dữ liệu email logs

## Monitoring

### Metrics quan trọng
- **Success rate**: Tỷ lệ email gửi thành công
- **Delivery time**: Thời gian gửi email
- **Error types**: Loại lỗi phổ biến
- **Volume**: Số lượng email theo thời gian

### Alerts
- Email failure rate > 10%
- SMTP connection errors
- Rate limit exceeded
- Authentication failures

## Support

### Tài liệu tham khảo
- [Gmail SMTP Settings](https://support.google.com/mail/answer/7126229)
- [Outlook SMTP Settings](https://support.microsoft.com/en-us/office/pop-imap-and-smtp-settings-8361e398-8af4-4e97-b147-6c6c4ac95353)
- [SendGrid Documentation](https://docs.sendgrid.com/)
- [Mailgun Documentation](https://documentation.mailgun.com/)

### Liên hệ
- Tạo issue trên GitHub
- Email: support@company.com
- Slack: #hr-system-support
