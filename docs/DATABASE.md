# Database Documentation

**Tài liệu Cơ sở Dữ liệu Toàn diện - Schema, Quan hệ thực thể & 16 CSV Templates**

---

## 📑 Table of Contents

1. [Schema Overview (Tổng quan Hệ thống Cơ sở dữ liệu)](#schema-overview)
2. [Module Tables (Bảng dữ liệu theo Phân hệ)](#module-tables)
   - [Tuyển dụng & Ứng viên (Recruitment & Candidates)](#1-tuyển-dụng--ứng-viên)
   - [Quản lý Tài sản & Tài nguyên IT (Assets & User Resources)](#2-quản-lý-tài-sản--tài-nguyên-it)
   - [Cổng Wiki & Ký số Quy định (Wiki & DocSign)](#3-cổng-wiki--ký-số-quy-định)
   - [Quản lý Kho & In Tem (Warehouse & Label Printing)](#4-quản-lý-kho--in-tem)
   - [Hệ thống Phân quyền (RBAC Permission System)](#5-hệ-thống-phân-quyền)
   - [Hệ thống Bình chọn (Voting System)](#6-hệ-thống-bình-chọn)
   - [Tiện ích & Nhật ký Kiểm toán (Utility & Security Audit)](#7-tiện-ích--nhật-ký-kiểm-toán)
3. [16 CSV Templates Mapping (Ánh xạ 16 file CSV Import/Export)](#16-csv-templates-mapping)
4. [Triggers & Stored Procedures (Hàm chạy ngầm & Triggers)](#triggers--stored-procedures)

---

## Schema Overview

Cơ sở dữ liệu của dự án được triển khai trên nền tảng **Supabase PostgreSQL**. Để tối ưu hóa hiệu năng và tránh nhiễu thông tin, cơ sở dữ liệu đã được tinh giản cấu trúc từ 5 bảng tài sản cũ thành 3 bảng tài sản cốt lõi và bổ sung các bảng quan hệ thực thể động cho phân quyền và tuyển dụng.

### Sơ đồ Quan hệ thực thể (Tóm tắt các bảng chính)

```mermaid
erDiagram
    candidates ||--|| candidate_profiles : "1-1 candidate_id"
    candidates ||--o{ applications : "1-N candidate_id"
    application_status_options ||--o{ applications : "defines status"
    email_templates ||--o{ application_status_options : "assigns auto_email"
    email_templates ||--o{ email_logs : "logs sent template"
    applications ||--o{ email_logs : "contains email logs"

    basic_assets }o--o| profiles : "assigned_to"
    user_resources }o--o| profiles : "allocated_to"
    basic_assets ||--o{ asset_relationships : "parent asset"
    user_resources ||--o{ asset_relationships : "child resource"
    basic_assets ||--o{ asset_handovers : "hands over"
    user_resources ||--o{ asset_handovers : "hands over"

    wiki_posts ||--o{ wiki_post_views : "views log"
    docsign_templates ||--o{ signatures : "stores signatures"
    wiki_posts ||--o{ acknowledgments : "stores read consent"

    roles ||--o{ role_permissions : "maps roles to perms"
    permissions ||--o{ role_permissions : "maps perms to roles"
    profiles ||--o{ user_roles : "grants roles to users"

    vote_acts ||--o{ vote_scores : "scores act"
    vote_judges ||--o{ vote_scores : "gives score"
```

---

## Module Tables

### 1. Tuyển dụng & Ứng viên

#### **candidates** - Thông tin cá nhân ứng viên

- `id` (UUID, Primary Key, Auto): Định danh ứng viên.
- `email` (VARCHAR, Unique, Required): Email liên hệ.
- `full_name` (VARCHAR, Required): Họ và tên ứng viên.
- `phone` (VARCHAR): Số điện thoại.
- `gender` (VARCHAR): Giới tính (liên kết với `gender_options`).
- `address` (TEXT): Địa chỉ thường trú.
- `linkedin_url` (TEXT): Đường dẫn hồ sơ LinkedIn.
- `cv_url` (TEXT): Đường dẫn tệp tin CV lưu trên Storage.
- `source` (VARCHAR): Nguồn ứng tuyển (liên kết với `candidate_sources`).
- `suggested_position` (TEXT): Vị trí đề xuất.
- `career_level` (TEXT): Cấp bậc nghề nghiệp.
- `department` (TEXT): Phòng ban đề xuất ứng tuyển.
- `ai_confidence_score` (NUMERIC): Điểm tin cậy của phân tích AI.

#### **candidate_profiles** - Thông tin chuyên môn chi tiết (1-1 với candidates)

- `candidate_id` (UUID, Primary Key, Foreign Key -> `candidates.id`): Liên kết ứng viên.
- `birthday` (DATE): Ngày sinh.
- `marital_status` (VARCHAR): Tình trạng hôn nhân.
- `nationality` (VARCHAR): Quốc tịch.
- `salary_expectation_low` / `salary_expectation_high` (NUMERIC): Lương mong muốn tối thiểu/tối đa.
- `experience_years` (INTEGER): Số năm kinh nghiệm.
- `skills` (TEXT): Danh sách kỹ năng (chuỗi văn bản thô).
- `technical_skills` / `soft_skills` (JSONB): Mảng kỹ năng chuyên môn / kỹ năng mềm.
- `education` / `work_history` / `certs` (JSONB): Lịch sử học vấn, lịch sử làm việc, bằng cấp chứng chỉ (lưu dạng mảng cấu trúc JSON).
- `cv_summary` (TEXT): Tóm tắt nội dung CV do AI Gemini viết.

#### **applications** - Hồ sơ ứng tuyển của ứng viên

- `id` (UUID, Primary Key): Định danh hồ sơ.
- `candidate_id` (UUID, Foreign Key -> `candidates.id`): Liên kết ứng viên.
- `position` (VARCHAR, Required): Vị trí ứng tuyển thực tế.
- `department` (VARCHAR): Phòng ban tuyển dụng.
- `status` (VARCHAR, default 'PENDING'): Trạng thái hồ sơ (PENDING, INTERVIEW, ACCEPT, REJECT, WITHDRAWN).
- `priority` (VARCHAR, default 'NORMAL'): Mức độ ưu tiên (LOW, NORMAL, HIGH).
- `hr_handler` (VARCHAR): Tên HR phụ trách.
- `applied_date` (TIMESTAMPTZ): Ngày nộp hồ sơ.
- `notes` (TEXT): Ghi chú của HR.

#### **interview_schedules** - Lịch phỏng vấn ứng viên

- `id` (UUID, Primary Key): Định danh lịch.
- `application_id` (UUID, Foreign Key -> `applications.id`): Liên kết hồ sơ ứng tuyển.
- `interview_date` (TIMESTAMPTZ): Thời gian phỏng vấn.
- `interview_round` (INTEGER): Vòng phỏng vấn (1, 2, 3...).
- `interviewer_id` (UUID, Foreign Key -> `company_contacts.id`): Người phỏng vấn chính.
- `location` (TEXT): Địa điểm hoặc liên kết họp online.
- `google_event_id` / `outlook_event_id` (TEXT): ID đồng bộ lịch biểu ngoại vi.

---

### 2. Quản lý Tài sản & Tài nguyên IT

#### **basic_assets** - Tài sản vật chất doanh nghiệp (Laptops, Printers, Routers...)

- `id` (UUID, Primary Key): Định danh tài sản.
- `asset_code` (VARCHAR, Unique, Required): Mã tài sản (vd: LAPTOP-001, RTR-005).
- `asset_name` (TEXT, Required): Tên tài sản.
- `category` (VARCHAR, Required): COMPUTER, SERVER, MOBILE, PRINTER, CAMERA, MEETING_EQUIPMENT, SIM_CARD, OTHER.
- `subcategory` (VARCHAR): Phân nhóm nhỏ (vd: Router, Switch, Access Point).
- `status` (VARCHAR, default 'ACTIVE'): Trạng thái (ACTIVE, MAINTENANCE, RETIRED, LOST, DAMAGED, IN_STOCK, PLANNED).
- `condition` (VARCHAR, default 'GOOD'): Tình trạng vật lý (NEW, EXCELLENT, GOOD, FAIR, POOR, BROKEN).
- `assigned_to` (VARCHAR): Tên người được bàn giao sử dụng.
- `assigned_date` (DATE): Ngày bàn giao sử dụng.
- `purchase_price` (NUMERIC) / `purchase_date` (DATE): Giá mua và ngày mua tài sản.
- _Hardware Specs (cpu, ram, storage, gpu, os)_: Cấu hình phần cứng đối với máy tính/máy chủ.
- _Network (ip_address, mac_address, hostname)_: Cấu hình mạng đối với thiết bị mạng, máy in, camera.

#### **user_resources** - Tài nguyên cấp phát (Email, SIM, License phần mềm)

- `id` (UUID, Primary Key): Định danh tài nguyên.
- `employee_id` (VARCHAR, Required): Mã nhân viên sở hữu.
- `employee_name` (TEXT, Required): Họ tên nhân viên.
- `resource_type` (VARCHAR, Required): EMAIL_ACCOUNT, SOFTWARE_LICENSE, SIM_CARD, APPLICATION_ACCESS, DATABASE_ACCESS, SYSTEM_ACCESS, OTHER.
- `resource_name` (TEXT, Required): Tên tài nguyên (vd: MISA AMIS, SIM Viettel SME).
- `username` / `password` / `email_assigned` (TEXT): Thông tin đăng nhập tài nguyên cấp phát.
- `phone_number` / `imei` / `carrier` / `data_plan` (TEXT): Cấu hình SIM/Mobile Plan.
- `license_key` / `software_version` (TEXT): Cấu hình Key phần mềm.
- `status` (VARCHAR, default 'ACTIVE'): Trạng thái cấp phát (ACTIVE, INACTIVE, EXPIRED, REVOKED).

#### **contracts** - Hợp đồng dịch vụ SaaS & Tên miền (SaaS, Domains)

- `id` (UUID, Primary Key): Định danh hợp đồng.
- `contract_number` (VARCHAR, Unique, Required): Số hợp đồng.
- `contract_title` (TEXT, Required): Tiêu đề hợp đồng.
- `contract_type` (VARCHAR, default 'SERVICE'): SERVICE (bản quyền SaaS), DOMAIN (tên miền), HOSTING, MAINTENANCE, LEASE.
- `counterparty_name` (TEXT, Required): Tên đối tác/nhà cung cấp.
- `status` (VARCHAR, default 'ACTIVE'): Trạng thái (DRAFT, ACTIVE, EXPIRED, CANCELLED, PENDING_RENEWAL).
- `contract_value` (NUMERIC) / `payment_schedule` (VARCHAR): Giá trị hợp đồng và kỳ hạn thanh toán (MONTHLY, QUARTERLY, YEARLY, ONE_TIME).
- `start_date` / `end_date` (DATE): Ngày hiệu lực và ngày hết hạn hợp đồng.
- `admin_url` / `admin_username` / `admin_password` (TEXT): Tài khoản quản trị dịch vụ.

#### **asset_handovers** - Biên bản bàn giao tài sản

- `id` (UUID, Primary Key): Định danh biên bản.
- `handover_code` (VARCHAR, Unique): Mã biên bản bàn giao.
- `employee_id` (VARCHAR): Nhân viên ký nhận bàn giao.
- `employee_name` (TEXT): Tên nhân viên.
- `token` (VARCHAR, Unique): Mã bảo mật để nhân viên truy cập ký biên bản mà không cần login.
- `status` (VARCHAR, default 'PENDING'): Trạng thái ký (PENDING, SIGNED, REJECTED).
- `signature_url` (TEXT): File ảnh chữ ký lưu trên Storage.
- `signed_at` (TIMESTAMPTZ): Thời điểm ký nhận.
- `items` (JSONB): Danh sách các thiết bị/tài nguyên chi tiết được bàn giao.

---

### 3. Cổng Wiki & Ký số Quy định

#### **wiki_posts** - Bài viết Wiki nội bộ

- `id` (UUID, Primary Key): Định danh bài viết.
- `title` (TEXT, Required): Tiêu đề bài viết.
- `slug` (TEXT, Unique): URL thân thiện.
- `content` (TEXT): Nội dung định dạng HTML/Markdown.
- `is_published` (BOOLEAN, default false): Trạng thái xuất bản.
- `require_signature` (BOOLEAN, default false): Đánh dấu bài viết yêu cầu nhân viên ký xác nhận (DocSign).

#### **signatures** - Chữ ký xác nhận chính sách (DocSign)

- `id` (UUID, Primary Key): Định danh chữ ký.
- `wiki_post_id` (UUID, Foreign Key -> `wiki_posts.id`): Liên kết bài viết yêu cầu ký.
- `user_id` (UUID, Foreign Key -> `profiles.id`): Nhân viên thực hiện ký.
- `signature_data` (TEXT): Chữ ký dạng ảnh Base64 hoặc đường dẫn URL ảnh lưu trên Storage.
- `ip_address` (INET): Địa chỉ IP thực hiện ký nhận.
- `signed_at` (TIMESTAMPTZ): Thời điểm ký.

---

### 4. Quản lý Kho & In Tem

#### **printing_products** - Sản phẩm/Tài sản cần in tem nhãn

- `id` (UUID, Primary Key): Định danh tem.
- `product_code` (VARCHAR, Required): Mã vạch/QR cần in.
- `product_name` (VARCHAR): Tên hiển thị trên tem nhãn.
- `status` (VARCHAR): Trạng thái in (PENDING, PRINTED).
- `print_qty` (INTEGER): Số lượng bản in cần thiết.
- `warehouse_id` (UUID, Foreign Key -> `inventory_warehouses.id`): Liên kết kho lưu trữ sản phẩm.

#### **inventory_tickets** - Phiếu kiểm kho hàng tháng/quý

- `id` (UUID, Primary Key): Định danh phiếu kiểm kho.
- `ticket_code` (VARCHAR, Unique): Mã phiếu kiểm kho.
- `warehouse_id` (UUID, Foreign Key -> `inventory_warehouses.id`): Kho cần kiểm tra.
- `status` (VARCHAR, default 'DRAFT'): Trạng thái phiếu (DRAFT, IN_PROGRESS, COMPLETED).
- `created_by` (UUID, Foreign Key -> `profiles.id`): Thủ kho phụ trách.

#### **scan_history** - Lịch sử quét mã vạch kiểm kho

- `id` (UUID, Primary Key): Định danh dòng quét.
- `ticket_id` (UUID, Foreign Key -> `inventory_tickets.id`): Liên kết phiếu kiểm kho tương ứng.
- `scanned_code` (VARCHAR, Required): Mã quét được.
- `scanned_by` (UUID, Foreign Key -> `profiles.id`): Người thực hiện quét.
- `scanned_at` (TIMESTAMPTZ): Thời gian quét.

---

### 5. Hệ thống Phân quyền

Hệ thống sử dụng mô hình quan hệ phân quyền (RBAC) chặt chẽ:

#### **permissions** - Danh mục các quyền chi tiết của hệ thống

- `id` (UUID, Primary Key): Định danh quyền.
- `code` (TEXT, Unique): Mã quyền dạng chuỗi (vd: `candidate.view`, `asset.delete`, `wiki.admin.view`).
- `name` (TEXT): Tên mô tả quyền.
- `module` (TEXT): Mô-đun chứa quyền (vd: `recruitment`, `it_assets`, `company_wiki`).

#### **roles** - Vai trò hệ thống (Admin, Giám đốc, HR Staff, Thủ kho...)

- `id` (UUID, Primary Key): Định danh vai trò.
- `code` (TEXT, Unique): Mã vai trò (vd: `super_admin`, `hr_manager`, `it_staff`, `warehouse_keeper`).
- `name` (TEXT): Tên vai trò.

#### **role_permissions** - Bảng liên kết vai trò và quyền (N-N)

- `id` (UUID, Primary Key).
- `role_id` (UUID, Foreign Key -> `roles.id`): Vai trò.
- `permission_id` (UUID, Foreign Key -> `permissions.id`): Quyền được gán cho vai trò này.

#### **user_roles** - Gán vai trò cho tài khoản người dùng (N-N)

- `id` (UUID, Primary Key).
- `user_id` (UUID, Foreign Key -> `auth.users.id`): Tài khoản người dùng.
- `role_code` (TEXT, Foreign Key -> `roles.code`): Mã vai trò gán cho người dùng này.

---

### 6. Hệ thống Bình chọn (Voting)

Phục vụ các cuộc thi tài năng hoặc bình chọn nội bộ của công ty:

- `vote_acts`: Lưu trữ danh sách tiết mục dự thi (tên tiết mục, mô tả, thể loại, người biểu diễn).
- `vote_judges`: Danh sách Ban giám khảo (Tên, Email, mã liên kết token `genlink` để truy cập trang chấm điểm bảo mật).
- `vote_scores`: Điểm số tổng hợp của từng giám khảo cho mỗi tiết mục.
- `vote_detailed_scores`: Điểm số chi tiết của giám khảo cho từng tiêu chí chấm điểm (`vote_scoring_criteria`).

---

### 7. Tiện ích & Nhật ký Kiểm toán

- `app_config`: Lưu các biến cấu hình động toàn hệ thống dạng key-value (vd: `ai_provider`, `smtp_port`).
- `company_info`: Thông tin metadata của doanh nghiệp (Địa chỉ, số điện thoại, tên Giám đốc nhân sự).
- `company_contacts`: Danh sách nhân sự nội bộ, phân loại ai có quyền phỏng vấn (`can_be_interviewer`), ai là HR Contact (`can_be_hr_contact`), ai được quyền gửi email (`can_send_emails`).
- `security_logs` / `security_audit_logs`: Nhật ký ghi lại các hành động nhạy cảm trong hệ thống (đăng nhập, thay đổi quyền, xem lương, xóa tài sản) kèm theo địa chỉ IP và User Agent để phục vụ kiểm toán an ninh.

---

## 16 CSV Templates Mapping

Hệ thống hỗ trợ import và xuất dữ liệu thông qua 16 biểu mẫu file CSV chuẩn tương ứng với các bảng cơ sở dữ liệu. Tất cả file template mẫu được lưu tại thư mục [docs/google-sheet-templates/](google-sheet-templates/).

| ID     | File Template                            | Bảng đích (DB Table)                | Cột chính trong CSV                                                             |
| :----- | :--------------------------------------- | :---------------------------------- | :------------------------------------------------------------------------------ |
| **02** | `02_Laptops_Template.csv`                | `basic_assets` (COMPUTER)           | Asset Code, Name, Manufacturer, Model, Serial Number, CPU, RAM, Storage         |
| **03** | `03_Mobiles_Template.csv`                | `basic_assets` (MOBILE)             | Asset Code, Name, Manufacturer, Model, IMEI, Phone Number, Color                |
| **04** | `04_Printers_Template.csv`               | `basic_assets` (PRINTER)            | Asset Code, Name, Location, IP Address, Toner Model, Serial Number              |
| **05** | `05_SIM_Cards_Template.csv`              | `user_resources` (SIM_CARD)         | Phone Number, Carrier, Data Plan, Employee Name, Department, Monthly Cost       |
| **06** | `06_Email_Accounts_Template.csv`         | `user_resources` (EMAIL_ACCOUNT)    | Email, Username, Password, Recovery Email, Department, Status                   |
| **07** | `07_Software_Licenses_Template.csv`      | `user_resources` (SOFTWARE_LICENSE) | Software Name, License Key, Employee Name, Department, Expiry Date              |
| **08** | `08_Software_Contracts_Template.csv`     | `contracts` (SERVICE)               | Contract Number, Title, Vendor, Start Date, End Date, Value, Payment Schedule   |
| **09** | `09_Domain_Contracts_Template.csv`       | `contracts` (DOMAIN)                | Contract Number, Domain Name, Registrar, Start Date, End Date, Value, Admin URL |
| **10** | `10_Network_Devices_Template.csv`        | `basic_assets` (NETWORK_DEVICE)     | Asset Code, Device Type, Location, IP Address, WiFi Name, Admin User/Pass       |
| **11** | `11_Email_Tflexvn_Template.csv`          | `user_resources` (EMAIL_ACCOUNT)    | Email, Username, Password, Recovery Email, Status (Tflexvn domain)              |
| **12** | `12_Server_Template.csv`                 | `basic_assets` (SERVER)             | Asset Code, Hostname, Server Model, OS, CPU Cores, RAM GB, IP Address           |
| **13** | `13_Email_KTT_Template.csv`              | `user_resources` (EMAIL_ACCOUNT)    | Email, Username, Password, Recovery Email, Status (KTT domain)                  |
| **14** | `14_Meeting_Room_Equipment_Template.csv` | `basic_assets` (MEETING_EQUIPMENT)  | Asset Code, Equipment Name, Location, Status, Serial Number                     |
| **15** | `15_Camera_System_Template.csv`          | `basic_assets` (CAMERA)             | Asset Code, Camera Name, Location, IP Address, RTSP URL, Status                 |
| **16** | `16_Purchase_Plan_Template.csv`          | `basic_assets` (OTHER)              | Asset Code, Name, Category, Planned Date, Estimated Cost, Status=PLANNED        |

---

## Triggers & Stored Procedures

Một số hàm chức năng chạy trong hệ quản trị cơ sở dữ liệu PostgreSQL (Stored Procedures) hỗ trợ các tác vụ tự động hóa:

1.  `fn_candidate_status_webhook()`: Trigger kích hoạt khi hồ sơ tuyển dụng (`applications`) cập nhật cột `status`. Hàm này tự động tạo một lệnh nhiệm vụ gửi email và ghi nhận vào bảng `webhook_queue`.
2.  `handle_new_user()`: Tự động khởi tạo bản ghi hồ sơ cá nhân (`profiles`) cho tài khoản ngay khi đăng ký tài khoản mới thông qua Supabase Auth.
3.  `get_permission_structure(user_id)`: Hàm RPC phân tích vai trò của người dùng (`user_roles`) và trả về cây cấu trúc phân quyền chi tiết của người dùng đó để hiển thị menu sidebar và phân quyền tương tác trên giao diện UI.
4.  `broadcast_wiki_post(wiki_id)`: Hàm RPC tự động gửi bài viết Wiki mới đến hàng đợi thông báo của toàn bộ nhân sự công ty.

---

**Last Updated**: 2026-06-07  
**Database version**: 3.0 (Tích hợp Toàn hệ thống)
