# 🚀 Hướng dẫn Deploy lên Vercel

## Bước 1: Deploy lên Vercel

1. Vào https://vercel.com và đăng nhập
2. Click "Import Project" 
3. Chọn repository GitHub này
4. Vercel sẽ tự động detect và deploy

## Bước 2: Cấu hình Email trong Vercel

**QUAN TRỌNG**: Phải cấu hình Gmail credentials trong Vercel Dashboard:

1. Vào Vercel Dashboard > Dự án > Settings > Environment Variables
2. Thêm 2 variables:

```
GMAIL_USER = nhanansu@kienthanhtin.com
GMAIL_APP_PASSWORD = zkhc fsfr hpwi osrg
```

### Để lấy Gmail App Password:
1. Vào Google Account: https://myaccount.google.com/security
2. Bật 2-Step Verification 
3. Tạo App Password: https://myaccount.google.com/apppasswords
4. Chọn "Mail" và device tương ứng
5. Copy password được tạo (16 ký tự)

## Bước 3: Test Email System

Sau khi deploy và cấu hình xong:

1. Vào ứng dụng đã deploy
2. Vào **Email Configuration** 
3. Tạo config mới với method = **DIRECT**
4. Test gửi email - sẽ gửi email thật thay vì simulation

## Architecture

```
Frontend (Vercel) → API Route (/api/send-email) → Gmail SMTP → Real Email
```

- **Development**: Sử dụng localhost:3001 (nếu có)
- **Production**: Sử dụng Vercel API route tự động

## Troubleshooting

- Nếu vẫn hiện "simulation": Check environment variables trong Vercel
- Nếu email không gửi được: Check Gmail App Password có đúng không
- Logs có thể xem trong Vercel Dashboard > Functions