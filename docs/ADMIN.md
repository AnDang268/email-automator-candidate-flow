# Admin Guide

**Hướng dẫn Quản trị Hệ thống, Danh mục & Phân quyền (KTT Portal)**

---

## 📑 Table of Contents

1. [Access & Permissions (Quyền truy cập)](#access--permissions)
2. [Master Data Management (Quản lý Danh mục)](#master-data-management)
3. [User & Permissions Administration (Quản lý Người dùng & Ma trận Quyền)](#user--permissions-administration)
4. [Credentials Vault (Két sắt Mật khẩu)](#credentials-vault)
5. [Wiki & Policy Signing Administration (Quản trị Wiki & DocSign)](#wiki--policy-signing-administration)
6. [Bulk Printing & Warehouse Config (Quản lý In tem & Kho hàng)](#bulk-printing--warehouse-config)
7. [Talent Show Voting Administration (Quản trị Bình chọn Cuộc thi)](#talent-show-voting-administration)

---

## Access & Permissions

Để truy cập các màn hình quản trị, tài khoản của bạn cần có vai trò `admin` hoặc được cấp phát quyền hạn phù hợp thông qua phân quyền động.

*   **Đăng nhập Quản trị**: Truy cập trang `/auth` để đăng nhập.
*   **Trang Quản trị Hệ thống chính**: Điều hướng đến `/master-data` hoặc `/users` từ thanh Sidebar.

---

## Master Data Management

Màn hình quản trị danh mục chính được thiết kế tại trang **`ImprovedMasterDataManagement.tsx`** (Đường dẫn: `/master-data`), dành riêng cho người dùng Admin để chỉnh sửa các danh mục nền tảng:

1.  **Phòng ban (`departments`)**: Thiết lập mã phòng ban và tên phòng ban (vd: IT, HR, Sales, Accounting).
2.  **Vị trí công việc (`positions`)**: Quản lý thông tin chức danh, mô tả công việc, yêu cầu tuyển dụng, mức lương trần/sàn và phân bổ người phỏng vấn mặc định.
3.  **Thông tin Công ty (`company_info`)**: Cấu hình tên công ty, địa chỉ trụ sở, chi nhánh, mã số thuế, email/hotline liên hệ và Giám đốc nhân sự đại diện ký tên.
4.  **Tùy chọn trạng thái ứng viên (`application_status_options`)**: Định cấu hình email tự động gửi khi ứng viên thay đổi trạng thái.

---

## User & Permissions Administration

### 1. Quản lý Người dùng (`/users`)
*   **Thêm mới nhân sự**: Tạo tài khoản đăng nhập trực tiếp hoặc liên kết nhân viên mới từ danh sách hồ sơ nhân sự.
*   **Khóa tài khoản**: Bật/tắt trạng thái hoạt động (`is_active`) của tài khoản nhân viên để chặn đăng nhập tức thời.

### 2. Ma trận phân quyền (`/permission-matrix`)
*   Hiển thị trực quan bảng quan hệ giữa các Vai trò (Roles) và các Quyền chi tiết (Permissions).
*   Admin có thể nhấp chọn để bật/tắt quyền truy cập đối với từng vai trò, phân quyền chi tiết đến từng hành động: Xem (View), Thêm (Add), Sửa (Edit), Xóa (Delete) trên từng mô-đun chức năng.

---

## Credentials Vault

Admin quản lý két sắt mật mã (`/users` tab Vault hoặc `/credential-vault` nếu có) để lưu trữ an toàn các tài khoản dùng chung của công ty:
*   Mã hóa mật khẩu bằng thuật toán đối xứng `pgcrypto` trong Postgres.
*   Chỉ các tài khoản được cấp quyền đặc quyền mới hiển thị nút "Giải mã và Xem mật khẩu". Mọi thao tác xem mật khẩu đều bị ghi nhật ký kiểm toán.

---

## Wiki & Policy Signing Administration

Quản trị viên cổng thông tin Wiki (`/wiki/admin`) có các quyền:
*   **Soạn thảo tài liệu mới**: Sử dụng trình soạn thảo Rich Text (`WikiDocComposerPage.tsx`) hỗ trợ chèn ảnh, liên kết, bảng biểu.
*   **DocSign Setup**: Bật tùy chọn "Yêu cầu ký số" khi ban hành các quy định, cam kết nội bộ.
*   **Giám sát ký nhận**: Xem danh sách thống kê thời gian thực ai đã đọc, ai đã ký cam kết chính sách (kèm hình ảnh chữ ký dạng canvas).

---

## Bulk Printing & Warehouse Config

Quản trị viên quản lý in tem nhãn và kiểm kho (`/printing`, `/bulk-printing`):
*   **Cấu hình Warehouse**: Quản lý danh sách các kho vật lý.
*   **Thiết lập nhãn in**: Điều chỉnh khoảng cách lề tem QR, độ phân giải máy in nhãn, thiết lập in hàng loạt.
*   **Kiểm toán kiểm kho**: Xem báo cáo kiểm kho (`/warehouse-report`) được gửi lên từ điện thoại của thủ kho, kiểm tra chênh lệch số tồn kho thực tế so với sổ sách database.

---

## Talent Show Voting Administration

Quản trị viên cuộc thi tài năng (`/voting/admin`):
*   Khởi tạo tiết mục dự thi, cấu hình tiêu chí chấm điểm và trọng số.
*   Sinh link token bảo mật gửi riêng cho từng Giám khảo để chấm điểm.
*   Theo dõi tiến độ chấm điểm, khóa sổ chấm điểm và xuất báo cáo kết quả xếp hạng tiết mục.

---

## Related Legacy Docs
Tham khảo các tài liệu phân tích nghiệp vụ cũ trong thư mục lưu trữ:
*   [docs/archive/BATCH_CV_IMPORT_SOLUTION.md](archive/BATCH_CV_IMPORT_SOLUTION.md) - Giải pháp import CV hàng loạt.
*   [docs/archive/EVALUATION_SYSTEM_DESIGN.md](archive/EVALUATION_SYSTEM_DESIGN.md) - Thiết kế phiếu đánh giá.
*   [docs/archive/INTERVIEW_ROUTING_SYSTEM.md](archive/INTERVIEW_ROUTING_SYSTEM.md) - Định tuyến phỏng vấn.

---

**Last Updated**: 2026-06-07  
**Admin Guide version**: 3.0
