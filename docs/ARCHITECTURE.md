# System Architecture

**Tài liệu Kiến trúc Hệ thống Toàn diện - KTT Corporation Portal**

---

## 📑 Table of Contents

1. [High-Level Architecture (Kiến trúc Tổng thể)](#high-level-architecture)
2. [Tech Stack Details (Chi tiết Công nghệ)](#tech-stack-details)
3. [Component Architecture (Cấu trúc Thư mục và Thành phần)](#component-architecture)
4. [Core Logic Flows (Các Luồng Nghiệp vụ cốt lõi)](#core-logic-flows)
   - [Luồng AI CV Parser (Xử lý ứng viên)](#luồng-ai-cv-parser)
   - [Luồng Email Tự động & AI (Recruitment Email)](#luồng-email-tự-động--ai)
   - [Luồng Ký số & Cam kết Chính sách (Wiki DocSign)](#luồng-ký-số--cam-kết-chính-sách)
   - [Luồng Bàn giao Thiết bị & Ký nhận (Asset Handover)](#luồng-bàn-giao-thiết-bị--ký-nhận)
   - [Luồng Kiểm kho Di động & Desktop (Warehouse Auditing)](#luồng-kiểm-kho-di-động--desktop)
5. [UI-Database Mapping (Ánh xạ Trang Giao diện và Bảng Dữ liệu)](#ui-database-mapping)

---

## High-Level Architecture

Hệ thống được thiết kế theo mô hình **SPA kết hợp Edge Computing & Hybrid Backend**, giao tiếp trực tiếp với Supabase cho các tác vụ lưu trữ và phân quyền, đồng thời ủy quyền các tác vụ nặng (như gửi email SMTP, AI CV parsing, AI proxy) cho các Express services chạy cục bộ hoặc các Supabase Edge Functions.

```
┌─────────────────────────────────────────────────────────────────┐
│                           Client App                            │
│  React + TypeScript + Vite + Tailwind + Capacitor (Android)    │
└────────────────┬────────────────────────────────┬────────────────┘
                 │                                │
                 │ REST / Supabase Client         │ REST API (port 3001/3002)
┌────────────────▼────────────────────────────────▼───────────────┐
│                        Backend Services                         │
│  ┌──────────────────────────────┐  ┌──────────────────────────┐ │
│  │       Supabase Backend       │  │      Express Server      │ │
│  │  ┌────────────┐┌──────────┐  │  │  ┌────────────────────┐  │ │
│  │  │ PostgreSQL ││ Storage  │  │  │  │ email-server (3001)│  │ │
│  │  │ RLS Enabled││ CVs/Wiki │  │  │  │ Nodemailer - SMTP  │  │ │
│  │  └────────────┘└──────────┘  │  │  └────────────────────┘  │ │
│  │  ┌────────────┐┌──────────┐  │  │  ┌────────────────────┐  │ │
│  │  │ RPC Funcs  ││ Edge Fns │  │  │  │  ai-proxy (3002)   │  │ │
│  │  │ RBAC perms ││ n8n hooks│  │  │  │ Gemini/OpenAI APIs │  │ │
│  │  └────────────┘└──────────┘  │  │  └────────────────────┘  │ │
│  └──────────────────────────────┘  └──────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack Details

### 1. Frontend & Mobile Wrapper

- **Framework**: React 18.3.1 (TypeScript 5.5)
- **Build Tool**: Vite 5.4.19
- **State & Caching**: `@tanstack/react-query` (quản lý trạng thái server-state, tự động đồng bộ và làm mới cache).
- **UI/UX**: Radix UI (Shadcn/ui) kết hợp Tailwind CSS. Phát triển theo tiêu chuẩn responsive Vercel Layout (max-width: 1170px, touch target tối thiểu 44px trên mobile).
- **Mobile App**: Capacitor 6.2 (Android wrapper), đóng gói phân hệ Wiki và Kiểm kho di động.

### 2. Backend & Database

- **Database**: Supabase PostgreSQL (RLS Policies enabled trên tất cả các bảng dữ liệu).
- **Auth**: Supabase Auth (quản lý người dùng, phân phối token JWT bảo mật).
- **Storage**: Supabase Storage lưu trữ tài liệu CV (`cv-uploads`), tài liệu Wiki/DocSign, ảnh chữ ký biên bản bàn giao (`handovers`).

### 3. Integration & Middleware

- **Email Sending**: Express Server sử dụng `nodemailer` kết nối với dịch vụ Gmail SMTP (cấu hình qua Gmail App Password).
- **AI Models**: Google Generative AI (Gemini Flash/Pro) được sử dụng để phân tích CV và hỗ trợ soạn email cá nhân hóa.
- **PDF/Image Parsing**: `pdfjs-dist` trích xuất text từ file PDF; `tesseract.js` hỗ trợ nhận dạng chữ (OCR) đối với CV dạng ảnh.
- **QR/Barcode**: `qrcode.react` dùng để tạo mã QR động; `@zxing/library` và `html5-qrcode` dùng để giải mã vạch quét bằng camera.

---

## Component Architecture

Thư mục nguồn (`src/`) được tổ chức rõ ràng theo cấu trúc phân lớp chức năng:

```
src/
├── pages/                          # Các trang màn hình chính của ứng dụng
│   ├── Admin/                      # Quản trị hệ thống (Người dùng, Cấu hình)
│   ├── Voting/                     # Phân hệ Bình chọn Cuộc thi tài năng
│   ├── Wiki/                       # Cổng Wiki doanh nghiệp & DocSign
│   ├── HRDashboard.tsx             # Quản lý Ứng viên & Lập lịch Phỏng vấn
│   ├── AssetManagement.tsx         # Quản lý Tài sản Vật chất (basic_assets)
│   ├── UserResourceManagement.tsx  # Quản lý Tài nguyên Cấp phát (Email, SIM, Key)
│   ├── ContractManagement.tsx      # Quản lý Hợp đồng gia hạn (Domain, SaaS)
│   ├── HandoverSigningPage.tsx     # Ký biên bản bàn giao (Public Token)
│   ├── BulkQrPrintingPage.tsx      # In tem QR hàng loạt cho tài sản/kho
│   ├── MobileTicketManager.tsx     # Quản lý kiểm kho bằng điện thoại di động
│   └── DesktopScannerPage.tsx      # Nhận diện kiểm kho qua súng quét USB
├── components/                     # Các UI Components dùng chung hoặc chuyên biệt
│   ├── ui/                         # Base components từ Shadcn/ui (Button, Dialog...)
│   ├── ImportExport/               # Linh hồn của hệ thống CSV Import/Export
│   └── email/                      # Hộp soạn thảo email, preview email
├── hooks/                          # Custom React Hooks (useAuth, usePermissions)
├── services/                       # Nơi chứa logic API & Services (aiService, emailService)
├── utils/                          # Bộ tiện ích (trích xuất file, bảo mật, định dạng)
└── types/                          # Định nghĩa kiểu dữ liệu TypeScript (database.types)
```

---

## Core Logic Flows

### Luồng AI CV Parser

```
[HR Tải lên CV] ──> [Lưu vào Supabase Storage]
                          │
                          ▼
              [Phát hiện định dạng file]
               ├── PDF   ──> pdfjs-dist trích xuất text
               └── Image ──> tesseract.js quét chữ (OCR)
                          │
                          ▼
            [Gửi text sang aiService (Gemini)]
            Prompt: "Hãy trích xuất 27 trường dữ liệu chuẩn JSON..."
                          │
                          ▼
            [Phân tích kết quả JSON trả về]
         (Tên, Ngày sinh, SĐT, Kỹ năng, Học vấn...)
                          │
                          ▼
             [Điền tự động vào Form UI]
            (HR kiểm tra lại và nhấn Lưu hồ sơ)
                          │
                          ▼
       [Lưu vào bảng candidates & candidate_profiles]
```

### Luồng Email Tự động & AI

```
[Cập nhật trạng thái Ứng tuyển] (Ví dụ: PENDING -> INTERVIEW)
                          │
                          ▼
      [Truy vấn bảng application_status_options]
  (Lấy mã template_code tương ứng, vd: INTERVIEW_INVITATION)
                          │
                          ▼
             [Truy vấn bảng email_templates]
        (Lấy tiêu đề mẫu & nội dung mẫu có biến)
                          │
                          ▼
         [Nạp dữ liệu ứng viên & công ty vào biến]
 (Thay thế các biến {{candidateName}}, {{interviewDate}}, {{companyName}}...)
                          │
                          ▼
            [Hiển thị Email Preview cho HR]
     (HR có thể nhấn nút "AI Refine" hoặc chỉnh sửa tay)
                          │
                          ▼
       [Gửi lệnh POST đến localhost:3001/api/send]
            (Gửi email thật qua Nodemailer SMTP)
                          │
                          ▼
       [Lưu kết quả gửi thành công vào email_logs]
```

### Luồng Ký số & Cam kết Chính sách (Wiki DocSign)

```
[Admin tạo bài đăng Wiki mới] ──> [Tích hợp yêu cầu Ký nhận (DocSign)]
                                              │
                                              ▼
                             [Gửi thông báo đến toàn nhân viên]
                                              │
                                              ▼
                             [Nhân viên đọc tài liệu trên Wiki]
                                              │
                                              ▼
                               [Nhấp chọn "Xác nhận & Ký tên"]
                             (Ký tên trên màn hình Signature Canvas)
                                              │
                                              ▼
                      [Lưu chữ ký dạng Base64 vào Supabase Storage]
                                              │
                                              ▼
                     [Ghi nhận trạng thái hoàn tất ký vào bảng signatures]
```

### Luồng Bàn giao Thiết bị & Ký nhận (Asset Handover)

```
[Admin chọn tài sản bàn giao] ──> [Tạo bản ghi bàn giao trong asset_handovers]
                                              │
                                              ▼
                                 [Sinh mã token bàn giao bảo mật]
                                              │
                                              ▼
                             [Gửi email chứa liên kết ký nhận cho nhân viên]
                                ( handovers/sign/{{token}} )
                                              │
                                              ▼
                             [Nhân viên truy cập trang ký công cộng]
                                (Không cần đăng nhập tài khoản)
                                              │
                                              ▼
                             [Xem danh sách thiết bị cần ký nhận]
                                (Laptop, RAM, SIM card, Email...)
                                              │
                                              ▼
                                  [Thực hiện ký tên điện tử]
                                              │
                                              ▼
                       [Cập nhật trạng thái basic_assets & user_resources]
```

### Luồng Kiểm kho Di động & Desktop (Warehouse Auditing)

```
       [Kiểm kho bằng Súng quét USB]                [Kiểm kho bằng Mobile App]
       (DesktopScannerPage: Quét nhanh)           (MobileTicketManager: Di động)
                     │                                          │
                     ▼                                          ▼
            [Lập phiếu kiểm kho]                       [Quét mã QR bằng Camera]
          (Bảng inventory_tickets)                     (Phát hiện mã tài sản/kho)
                     │                                          │
                     └────────────────────┬─────────────────────┘
                                          │
                                          ▼
                         [Đối chiếu tức thời với Database]
                         (Ghi nhận: Đủ / Thiếu / Thừa số lượng)
                                          │
                                          ▼
                         [Lưu lịch sử quét vào scan_history]
```

---

## UI-Database Mapping

Ánh xạ chi tiết giữa Giao diện người dùng (UI Page) và các Bảng dữ liệu chính (PostgreSQL Tables):

| Phân hệ (Module)     | Giao diện chính (UI Page)                           | Bảng dữ liệu chính (Primary Tables) | Bảng dữ liệu liên quan (Related Tables)                                   |
| :------------------- | :-------------------------------------------------- | :---------------------------------- | :------------------------------------------------------------------------ |
| **Tuyển dụng**       | `HRDashboard.tsx`, `CandidateDetailPage.tsx`        | `candidates`, `applications`        | `candidate_profiles`, `candidate_evaluations`, `positions`, `departments` |
| **Hồ sơ Ứng viên**   | `CandidateDetailPage.tsx`                           | `candidate_profiles`                | `documents` (CV File)                                                     |
| **Lịch phỏng vấn**   | `CalendarPage.tsx`                                  | `interview_schedules`               | `company_contacts` (Interviewer)                                          |
| **Tài sản IT**       | `AssetManagement.tsx`, `AssetDetailView.tsx`        | `basic_assets`                      | `asset_maintenance_logs`, `asset_history`                                 |
| **Tài nguyên**       | `UserResourceManagement.tsx`                        | `user_resources`                    | `profiles`, `asset_relationships`                                         |
| **Hợp đồng**         | `ContractManagement.tsx`                            | `contracts`                         | `notification_queue`, `notification_logs`                                 |
| **Bàn giao**         | `HandoverSigningPage.tsx`                           | `asset_handovers`                   | `basic_assets`, `user_resources`                                          |
| **In ấn**            | `BulkQrPrintingPage.tsx`, `LabelPrintingPage.tsx`   | `printing_products`                 | `printing_templates`, `printing_logs`                                     |
| **Quản lý Kho**      | `MobileTicketManager.tsx`, `DesktopScannerPage.tsx` | `inventory_tickets`                 | `inventory_warehouses`, `scan_history`                                    |
| **Wiki nội bộ**      | `WikiList.tsx`, `WikiDetail.tsx`                    | `wiki_posts`                        | `wiki_post_views`, `wiki_notification_reads`                              |
| **Ký số chính sách** | `WikiSigningPage.tsx`, `WikiDocComposerPage.tsx`    | `docsign_templates`                 | `signatures`, `acknowledgments`                                           |
| **Bình chọn**        | `ImprovedVotingDashboard.tsx`, `VotingAdmin.tsx`    | `vote_acts`, `vote_judges`          | `vote_scores`, `vote_detailed_scores`, `vote_scoring_criteria`            |
| **Phân quyền**       | `PermissionManagement.tsx`, `UserManagement.tsx`    | `user_roles`, `role_permissions`    | `roles`, `permissions`, `user_permissions`                                |
| **Hệ thống**         | `SettingsPage.tsx`, `EmailConfig.tsx`               | `app_config`, `company_info`        | `company_contacts`, `credentials_vault`                                   |

---

**Last Updated**: 2026-06-07  
**Architecture Version**: 3.0 (Tích hợp Toàn hệ thống)
