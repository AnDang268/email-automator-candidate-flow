# 📧 Supabase Email Confirmation Setup Guide

## ⚠️ Vấn đề

Email xác nhận đăng ký (confirmation email) đang gọi URL Vercel thay vì URL chính thức của hệ thống.

## 🔍 Nguyên nhân

Supabase Auth sử dụng **Site URL** được cấu hình trong Supabase Dashboard để tạo link xác nhận email, không phải URL từ application.

## ✅ Giải pháp

### Bước 1: Cấu hình Site URL trong Supabase Dashboard

1. Truy cập Supabase Dashboard:
   ```
   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/auth/url-configuration
   ```

2. Cập nhật **Site URL**:
   - **Development**: `http://localhost:5173`
   - **Production**: `https://hrflow.kienthanhtin.com`

3. Thêm **Redirect URLs** vào whitelist:
   ```
   http://localhost:5173/**
   https://hrflow.kienthanhtin.com/**
   ```

### Bước 2: Cấu hình Email Templates (Optional)

1. Truy cập Email Templates:
   ```
   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/auth/templates
   ```

2. Kiểm tra template "Confirm signup" để đảm bảo nó sử dụng đúng URL:
   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup">
     Xác nhận email của bạn
   </a>
   ```

### Bước 3: Cấu hình Environment Variables

**Development (.env):**
```bash
VITE_SITE_URL=http://localhost:5173
NEXT_PUBLIC_SITE_URL=http://localhost:5173
```

**Production (.env.production):**
```bash
VITE_SITE_URL=https://hrflow.kienthanhtin.com
NEXT_PUBLIC_SITE_URL=https://hrflow.kienthanhtin.com
```

### Bước 4: Deploy và Test

1. **Commit changes:**
   ```bash
   git add .
   git commit -m "fix: Configure email confirmation URLs to use correct site URL"
   git push
   ```

2. **Deploy to production** (nếu cần)

3. **Test email confirmation:**
   - Đăng ký tài khoản mới
   - Kiểm tra email
   - Xác nhận link trong email trỏ đúng về `https://hrflow.kienthanhtin.com`

## 🎯 Kết quả mong đợi

Sau khi cấu hình:
- ✅ Email confirmation links sẽ trỏ về `https://hrflow.kienthanhtin.com` (production)
- ✅ Email confirmation links sẽ trỏ về `http://localhost:5173` (development)
- ✅ Không còn redirect về Vercel URL

## 📝 Ghi chú

- **Auto-confirm trong development**: Hiện tại có trigger tự động confirm email cho development (file: `supabase/migrations/20251120000000_auto_confirm_email_for_development.sql`). Nếu muốn test email confirmation flow, cần disable trigger này.

- **Custom Email Service**: Hệ thống có custom email service (`AuthEmailService`) nhưng hiện tại Supabase Auth vẫn đang sử dụng built-in email system. Nếu muốn sử dụng custom email service, cần disable Supabase Auth emails và implement custom signup flow.

## 🔧 Troubleshooting

**Q: Email vẫn trỏ về Vercel URL?**
- Kiểm tra lại Site URL trong Supabase Dashboard
- Clear cache và thử lại
- Kiểm tra Redirect URLs whitelist

**Q: Email không được gửi?**
- Kiểm tra SMTP settings trong Supabase
- Xem logs trong Supabase Dashboard > Logs > Auth Logs

**Q: Link xác nhận bị lỗi "Invalid token"?**
- Kiểm tra Redirect URLs đã được thêm vào whitelist
- Đảm bảo token chưa hết hạn (mặc định: 24h)
