# Development & Coding Standards

**Tài liệu Quy ước Lập trình, Quy chuẩn Thiết kế Giao diện & AI Agent Guardrails**

---

## 📑 Table of Contents

1. [Coding Conventions (Quy ước Lập trình)](#coding-conventions)
2. [UI/UX Styling Standards (Quy chuẩn Thiết kế Giao diện)](#uiux-styling-standards)
3. [AI Agent Development Rules (Quy tắc cho AI Code Agent)](#ai-agent-development-rules)
4. [File & Directory Structure Rules (Quy tắc Tổ chức Thư mục)](#file--directory-structure-rules)

---

## Coding Conventions

### 1. Naming Standards (Quy chuẩn Đặt tên)
*   **React Components / Pages**: Đặt tên dạng `PascalCase` (vd: `HRDashboard.tsx`, `AssetDetailView.tsx`).
*   **Custom Hooks / Services / Utility Functions**: Đặt tên dạng `camelCase` (vd: `usePermissions.ts`, `candidateService.ts`, `csvUtils.ts`).
*   **Constants**: Đặt tên dạng `SCREAMING_SNAKE_CASE` (vd: `DEFAULT_ITEMS_PER_PAGE`, `API_LIMIT_RETRY`).
*   **CSS Classnames**: Sử dụng tiện ích Tailwind hoặc đặt tên dạng `kebab-case` nếu dùng vanilla CSS class.

### 2. TypeScript & Type Safety
*   Tuyệt đối **không sử dụng `any`** trong khai báo hàm, tham số đầu ra, hoặc các props của component. Sử dụng interface hoặc type để mô tả chính xác hình dạng dữ liệu.
*   Tận dụng kiểu dữ liệu tự động sinh ra từ cơ sở dữ liệu Supabase (`types/database.types.ts`) để đảm bảo tính an toàn dữ liệu từ database lên giao diện.
*   Sử dụng kiểu Generic rõ ràng đối với các hook Fetch hoặc các hàm xử lý dữ liệu chung.

### 3. Error Handling & User Feedback
*   Mọi tác vụ bất đồng bộ (gọi API, kết nối database, xử lý file) đều phải bọc trong khối `try/catch` có phạm vi hẹp (narrow try/catch).
*   Không bao giờ nuốt lỗi im lặng. Luôn thông báo lỗi thân thiện cho người dùng thông qua thư viện Toast (`sonner` hoặc `@radix-ui/react-toast`).
*   Đối với các trường hợp lỗi kết nối hoặc phân quyền, cung cấp các màn hình/thành phần hiển thị trạng thái lỗi hoặc tải dữ liệu dự phòng (graceful degradation).

---

## UI/UX Styling Standards

Dự án áp dụng **Quy chuẩn Giao diện Vercel Design Standards** để đem lại trải nghiệm sang trọng, đồng bộ và phản hồi nhanh.

### 1. Responsive Layout & Breakpoints
Thiết kế giao diện theo triết lý ưu tiên thiết bị di động (Mobile-first). Các điểm dừng breakpoints của Tailwind được thống nhất:
*   `sm`: `480px` (Màn hình điện thoại dọc)
*   `md`: `768px` (Màn hình điện thoại ngang/Máy tính bảng)
*   `lg`: `1024px` (Máy tính bảng lớn/Laptop nhỏ)
*   `xl`: `1280px` (Màn hình Desktop chuẩn)
*   `2xl`: `1440px` (Màn hình Desktop lớn)

### 2. Container & Touch Targets
*   **Khung hiển thị chính**: Luôn bọc nội dung trong class `.container-main` có độ rộng tối đa `1170px` (Theo chuẩn Vercel Container) để giao diện không bị dàn trải quá rộng trên màn hình lớn.
*   **Kích thước nhấp chọn (Touch Targets)**:
    *   Trên thiết bị di động: Chiều cao tối thiểu của nút, input, checkbox là `44px` để dễ nhấp bằng ngón tay.
    *   Trên Desktop: Chiều cao chuẩn tối thiểu là `40px` hoặc `36px` đối với các nút phụ.

### 3. Responsive Dialogs (Hộp thoại thích ứng)
*   Các hộp thoại thông báo/thêm mới (Dialog) phải hiển thị tràn màn hình ở dạng Bottom Sheet trên điện thoại di động để dễ thao tác bằng một tay, và tự động thu nhỏ căn giữa màn hình (Modal) trên Desktop.
*   Sử dụng các lớp CSS tiện ích từ `src/styles/dialog-responsive.css` để định dạng hộp thoại thích ứng.

---

## AI Agent Development Rules

Đối với các AI Agent (Claude Code, Cursor, GitHub Copilot) khi tự động chỉnh sửa hoặc phát sinh mã nguồn trong dự án này, phải tuân thủ nghiêm ngặt 3 quy tắc sau:

### Quy tắc 1: Email Templates phải luôn lấy từ Database
*   **Tuyệt đối không hardcode** chuỗi văn bản email trong các components React.
*   Nội dung email phải được tải từ bảng `email_templates` trong cơ sở dữ liệu thông qua hàm API hoặc RPC để HR có thể thay đổi tùy ý qua giao diện quản trị.

### Quy tắc 2: Không bypass cơ chế bảo mật RLS
*   Tất cả các truy vấn dữ liệu từ Client React phải được thực hiện thông qua Supabase Client anon key để duy trì chính sách **Row Level Security (RLS)**.
*   Không bao giờ nhúng mã khóa dịch vụ hệ thống (`service_role` key) vào mã nguồn Frontend. Nếu cần xử lý dữ liệu đặc quyền, viết SQL RPC function và bọc kiểm tra quyền phù hợp.

### Quy tắc 3: Bảo toàn tính tương thích ngược (Backward Compatibility)
*   Các chỉnh sửa mã nguồn không được làm hỏng luồng hoạt động hiện tại của 6 phân hệ lớn.
*   Khi sửa đổi bảng dữ liệu, luôn viết file SQL migration trong thư mục `supabase/migrations/` thay vì thay đổi trực tiếp trên database.

---

## File & Directory Structure Rules

Thư mục gốc của dự án được coi là vùng bất khả xâm phạm.

### 1. Quy định về file ở Root
Chỉ cho phép các file cấu hình hệ thống nằm ở thư mục gốc:
*   File cấu hình: `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.js`.
*   Tài liệu cốt lõi: `README.md`, `.gitignore`, `.npmrc`.
*   Tuyệt đối không để các file script nháp, file log xuất dữ liệu (`.txt`, `.json`), hoặc file backup mã nguồn tại thư mục gốc.

### 2. Quy định về Thư mục `scripts/`
Các script kiểm tra dữ liệu hoặc hỗ trợ phát triển phải được phân nhóm đúng thư mục con:
*   `scripts/database/setup/`: Script khởi tạo dữ liệu ban đầu.
*   `scripts/database/check/`: Script chạy chẩn đoán, kiểm tra trạng thái database.
*   `scripts/database/fix/`: Script sửa đổi dữ liệu tạm thời.

---

**Last Updated**: 2026-06-07  
**Development standards version**: 3.0
