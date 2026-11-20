# 🚀 AI-Powered HR Automation & IT Asset Management Portal (KTT Portal)

Hệ thống Cổng thông tin tích hợp quản trị doanh nghiệp toàn diện dành cho **CÔNG TY TNHH KIÊN THÀNH TÍN (KTT)** và thương hiệu **Tflexvn**. Dự án tích hợp các tính năng tự động hóa tuyển dụng bằng AI, quản lý vòng đời tài sản/tài nguyên IT, Wiki nội bộ & ký số chính sách, in tem nhãn QR/quét kho di động và hệ thống bình chọn cuộc thi tài năng.

---

## 📑 Core Modules (Các Phân hệ Hệ thống)

### 1. Phân hệ Tuyển dụng & Quản lý Ứng viên (Candidate Flow)

- **Quản lý Vị trí & Hồ sơ**: Theo dõi các vị trí tuyển dụng (`positions`), quy trình ứng tuyển (`applications`), và thông tin ứng viên (`candidates`, `candidate_profiles`).
- **AI CV Parser**: Tải lên CV (PDF/DOCX/Ảnh), tự động trích xuất nội dung văn bản và gửi tới **Google Gemini API** để phân tích và điền tự động 27 trường thông tin chi tiết vào hồ sơ ứng viên.
- **Lập lịch & Đồng bộ Lịch phỏng vấn**: Phân bổ người phỏng vấn, lập lịch họp và đồng bộ trực tiếp lên **Google Calendar / Outlook Calendar** của nhân viên.
- **Tự động hóa Email**: Gửi thư mời phỏng vấn, thư từ chối hoặc thư mời nhận việc tự động theo trạng thái hồ sơ thông qua Gmail SMTP của Express Email Server hoặc n8n.

### 2. Quản lý Tài sản & Tài nguyên IT (IT Asset & Resource)

- **Tài sản Vật chất (`basic_assets`)**: Quản lý vòng đời (Mua sắm → Bàn giao → Bảo trì → Thanh lý) của 8 nhóm thiết bị: Laptop/PC, Thiết bị di động, Máy in, Máy chủ, Camera, Thiết bị phòng họp, Thiết bị mạng, Kế hoạch mua sắm.
- **Cấp phát Tài nguyên (`user_resources`)**: Quản lý tài khoản email công vụ, thẻ SIM di động và bản quyền phần mềm (như MISA, Office 365) của nhân viên.
- **Hợp đồng bản quyền & Tên miền (`contracts`)**: Theo dõi hạn gia hạn, chi phí, tài khoản quản trị của các tên miền và phần mềm dịch vụ (SaaS).
- **Biên bản Bàn giao & K ký số**: Sinh biên bản bàn giao tự động, gửi link ký nhận qua mã token bảo mật cho nhân viên thực hiện ký tên điện tử trên màn hình cảm ứng.

### 3. Cổng thông tin Wiki & Ký số Quy định (Wiki & DocSign)

- **Wiki nội bộ**: Đăng tải thông báo, nội quy công ty và tài liệu hướng dẫn công việc. Thống kê tương tác và lượt xem (`wiki_post_views`).
- **DocSign (K ký nhận chính sách)**: Tạo các mẫu cam kết/quy định ký số. Yêu cầu toàn bộ hoặc một nhóm nhân viên xác nhận đã đọc, ký tên cam kết và lưu trữ chữ ký bảo mật.

### 4. Quản lý Kho & In Tem QR (Barcode Printing & Scanner)

- **In nhãn QR hàng loạt**: Thiết kế tem nhãn (kích thước, font chữ, độ lệch biên) và in tem QR cho tài sản hoặc thành phẩm in ấn.
- **Kiểm kho di động**: Quét mã vạch/QR bằng camera điện thoại hoặc súng quét USB để lập phiếu kiểm kho (`inventory_tickets`), đối chiếu thực tế tồn kho.

### 5. Phân quyền & Quản trị Hệ thống (Relational RBAC & Security)

- **Phân quyền Động nhiều cấp (RBAC)**: Phân quyền vai trò chi tiết theo từng mô-đun cấp 0, 1, 2 và hành động (Xem, Thêm, Sửa, Xóa).
- **Bảo mật Thông tin**: Enforce RLS trên tất cả các bảng dữ liệu Supabase, mã hóa két sắt chứa mật khẩu quản trị (`credentials_vault`), ghi nhật ký kiểm toán bảo mật (`security_logs`).

### 6. Phân hệ Bình chọn (Contest Voting)

- Quản lý tiết mục, ban giám khảo, mã token chấm điểm cá nhân của giám khảo, tiêu chí chấm điểm và bảng điểm tổng hợp của cuộc thi tài năng nội bộ.

---

## 🏗️ Technology Stack (Công nghệ sử dụng)

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS 3.4, Radix UI (Shadcn/ui).
- **State Management**: React Query (`@tanstack/react-query`) quản lý cache và invalidation.
- **Backend Services**:
  - **Supabase**: PostgreSQL Database, Auth (JWT), Edge Functions (logic ngầm), Storage buckets.
  - **Express Email Server**: Chạy cổng 3001 xử lý SMTP qua Gmail API (`nodemailer`).
  - **AI Proxy Server**: Chạy cổng 3002 làm cổng trung gian gọi các API AI (Gemini, OpenAI, Claude).
- **Mobile App Wrapper**: Capacitor build ứng dụng chạy trực tiếp trên Android (Wiki & Kiểm kho di động).

---

## 🔧 Setup & Installation (Cài đặt Môi trường)

Xem hướng dẫn chi tiết tại **[docs/SETUP.md](docs/SETUP.md)**.

### 1. Clone dự án và cài đặt dependencies

```bash
git clone https://github.com/AnDang268/email-automator-candidate-flow.git
cd email-automator-candidate-flow
npm install
```

### 2. Cài đặt biến môi trường

Tạo file `.env` ở thư mục gốc của dự án (không commit file này):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=server-only-service-role-key

# Gmail SMTP cho Server Gửi Email
GMAIL_USERNAME=nhansu@kienthanhtin.com
GMAIL_APP_PASSWORD=your-gmail-app-password
```

`SUPABASE_SERVICE_ROLE_KEY` and SMTP credentials are server-only. Never prefix them with `VITE_`.

### 3. Khởi chạy dự án ở Local

Dự án cung cấp lệnh gộp chạy đồng thời cả 3 dịch vụ (Vite Frontend, Express Email Server, AI Proxy):

```bash
npm run dev:full
```

- **Frontend**: http://localhost:5173
- **Email Server**: http://localhost:3001
- **AI Proxy**: http://localhost:3002

---

## 📚 System Documentation Index (Mục lục Tài liệu Hệ thống)

- **[DATABASE.md](docs/DATABASE.md)** - Cấu trúc chi tiết Database Schema của 6 phân hệ, sơ đồ thực thể và hướng dẫn Import dữ liệu từ 16 CSV templates.
- **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** - Sơ đồ kiến trúc tổng thể, luồng xử lý CV bằng AI, luồng gửi email tự động và ánh xạ Trang UI - Bảng DB.
- **[SETUP.md](docs/SETUP.md)** - Hướng dẫn chi tiết setup môi trường local, SMTP Gmail, API Keys, deploy Vercel và cấu hình Supabase.
- **[DEVELOPMENT.md](docs/DEVELOPMENT.md)** - Quy ước lập trình, cấu trúc thư mục, chuẩn giao diện Vercel Standards và quy tắc phát triển dành cho AI Agent.
- **[API_REFERENCE.md](docs/API_REFERENCE.md)** - Tài liệu các endpoints Express API, Supabase Edge Functions và các hàm SQL RPC.
- **[SECURITY.md](docs/SECURITY.md)** - Cấu hình an toàn thông tin, an ninh dữ liệu, cơ chế mã hóa Vault và hướng dẫn RLS.
- **[EMAIL_SYSTEM.md](docs/EMAIL_SYSTEM.md)** - Quy tắc vận hành hệ thống Email, biến mẫu email và các cấu hình kích hoạt tự động theo trạng thái.

---

**🎯 Built for KTT Corporation - Consolidated System Version 3.0**
