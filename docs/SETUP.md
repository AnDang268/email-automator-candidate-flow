# Setup & Installation Guide

**Hướng dẫn Cài đặt Môi trường Phát triển và Triển khai Dự án KTT Portal**

---

## 📑 Table of Contents

1. [Quick Start (Khởi động Nhanh)](#quick-start)
2. [Prerequisites (Yêu cầu hệ thống)](#prerequisites)
3. [Environment Configuration (Cấu hình Biến môi trường)](#environment-configuration)
4. [Local Development (Chạy dự án ở local)](#local-development)
5. [Database & Storage Setup (Cấu hình Supabase)](#database--storage-setup)
6. [Nodemailer SMTP Setup (Cấu hình gửi email Gmail)](#nodemailer-smtp-setup)
7. [Production Deployment (Triển khai Production)](#production-deployment)

---

## Quick Start

Chạy 4 bước sau để khởi chạy dự án trong 5 phút ở local:

```bash
# 1. Clone & Install dependencies
git clone https://github.com/AnDang268/email-automator-candidate-flow.git
cd email-automator-candidate-flow
npm install

# 2. Cài đặt thư mục Express Server
cd server
npm install
cd ..

# 3. Tạo file cấu hình môi trường
cp .env.example .env.local
# Biên tập file .env.local và điền các thông tin bảo mật (Supabase, Gemini API, SMTP)

# 4. Chạy toàn bộ các dịch vụ bằng một lệnh duy nhất
npm run dev:full
```

---

## Prerequisites

Hệ thống yêu cầu các thành phần môi trường cài đặt sẵn:

- **Node.js**: Phiên bản `>= 20.0.0` (Khuyên dùng bản LTS mới nhất).
- **npm**: Phiên bản `>= 10.0.0`.
- **Supabase Account**: Để tạo DB, Storage và quản lý User.
- **Gmail Account**: Tài khoản email KTT dùng để gửi thư phỏng vấn (yêu cầu bật xác thực 2 lớp và tạo App Password).

---

## Environment Configuration

Tạo file `.env` tại thư mục gốc của dự án. File này chứa cấu hình local; không commit file này:

```env
# 1. Cấu hình Supabase kết nối Database & Storage
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=server-only-service-role-key

# 2. Cấu hình Google Gemini API cho server-side proxy
GEMINI_API_KEY=server-only-gemini-api-key

# 3. Cấu hình Gmail SMTP Server gửi mail Nodemailer (Express Server 3001)
GMAIL_USERNAME=nhansu@kienthanhtin.com
GMAIL_APP_PASSWORD=your-gmail-app-password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587

# 4. Cấu hình kết nối API của Client
VITE_EMAIL_API_URL=http://localhost:3001
VITE_AI_PROXY_URL=http://localhost:3002
```

`SUPABASE_SERVICE_ROLE_KEY`, SMTP passwords, and AI provider keys must remain server-only; never use a `VITE_` prefix for secrets.

---

## Local Development

Dự án sử dụng gói `concurrently` để khởi chạy đồng thời cả 3 dịch vụ trong một dòng lệnh duy nhất:

```bash
npm run dev:full
```

Lệnh này sẽ khởi chạy song song:

1.  **Vite Frontend** (Cổng `5173`): Giao diện ứng dụng Client (http://localhost:5173).
2.  **Express Email Server** (Cổng `3001`): Xử lý API gửi thư qua SMTP của Nodemailer.
3.  **Express AI Proxy** (Cổng `3002`): Proxy bảo mật chuyển tiếp yêu cầu đến các mô hình ngôn ngữ lớn (Gemini, Claude, GPT).

---

## Database & Storage Setup

### 1. Database Migrations

Nếu cài đặt database mới trên dự án Supabase cá nhân:

1.  Liên kết CLI với Supabase project:
    ```bash
    npx supabase link --project-ref <your-project-ref>
    ```
2.  Đẩy toàn bộ cấu hình lịch sử migrations lên cơ sở dữ liệu:
    ```bash
    npm run db:migrate:simple
    ```

### 2. Cấu hình Storage Buckets

Hệ thống sử dụng các bucket lưu trữ tệp tin trên Supabase Storage. Bạn cần đăng nhập vào Supabase Console và tạo các bucket sau với quyền truy cập Public hoặc phân quyền RLS tương thích:

- `cv-uploads`: Lưu trữ CV tải lên của ứng viên tuyển dụng.
- `wiki-documents`: Lưu trữ ảnh minh họa và file đính kèm trên Wiki bài viết.
- `handovers`: Lưu trữ ảnh chữ ký biên bản bàn giao tài sản.

---

## Nodemailer SMTP Setup

Hệ thống sử dụng SMTP của Gmail để gửi email phỏng vấn thật. Cần thực hiện các bước cấu hình sau:

1.  **Bật Xác minh 2 bước (2-Step Verification)** trên tài khoản Google dùng để gửi email.
2.  Truy cập trang [Google App Passwords](https://myaccount.google.com/apppasswords).
3.  Tạo một mật khẩu ứng dụng mới, đặt tên tùy chọn (vd: `KTT Portal Email Server`).
4.  Sao chép chuỗi mã gồm **16 ký tự** được sinh ra.
5.  Điền chuỗi mã này vào biến `GMAIL_APP_PASSWORD` trong file `.env.local` (Loại bỏ khoảng trắng nếu có hoặc giữ nguyên, hệ thống tự xử lý).

---

## Production Deployment

### Triển khai Client lên Vercel

1.  Đăng nhập vào [Vercel Console](https://vercel.com).
2.  Import repository dự án từ GitHub.
3.  Thiết lập Framework Preset: **Vite**.
4.  Cấu hình thư mục đầu ra: `dist`.
5.  Thêm toàn bộ các biến môi trường trong file `.env.local` vào cấu hình Environment Variables của dự án Vercel.
6.  Nhấn nút **Deploy**.

_Lưu ý_: Đối với môi trường Production, Express Email Server và Express AI Proxy cần được deploy lên một dịch vụ hosting NodeJS (như Render, Heroku hoặc VPS) và cập nhật địa chỉ API URL tương ứng vào biến `VITE_EMAIL_API_URL` và `VITE_AI_PROXY_URL`.

---

## Troubleshooting

### Lỗi build thất bại do Node Modules

```bash
# Xóa sạch dependencies và cài lại từ đầu
npm run clean:install
```

### Lỗi RLS khi truy vấn Supabase

Nếu tài khoản mới đăng nhập không xem được dữ liệu, chạy lệnh phân quyền bảo trì:

```bash
npm run fix:rls
```

---

**Last Updated**: 2026-06-07  
**Setup Guide version**: 3.0
