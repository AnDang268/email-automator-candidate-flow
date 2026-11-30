# Design System & UI/UX Standards (DESIGN.md)
*Single Source of Truth (SSOT) cho Kiến trúc Giao diện, Trải nghiệm Người dùng và Thành phần UI*

---

## 1. Triết lý Thiết kế (Design Philosophy)
Dự án **Email Automator & Enterprise Management** phục vụ Ban giám đốc (BOD), Quản lý Nhân sự (HR), Quản trị viên IT và Nhân viên nội bộ (Web + Android KTT Wiki).
* **High Information Density (Mật độ thông tin cao nhưng thông thoáng)**: Tối ưu không gian hiển thị bảng dữ liệu, biểu đồ KPI và danh mục mà không làm rối mắt.
* **Predictable & Consistent (Dự đoán & Nhất quán)**: 100% form, bảng, thanh công cụ chia sẻ cùng một tỷ lệ bo góc, chiều cao nút, typography và bảng màu.
* **Defensive & Responsive Layout**: Co giãn linh hoạt từ màn hình TV/Desktop 2K đến Tablet và Android Mobile App (Capacitor).

---

## 2. Bảng Màu Chuẩn (Color System - CSS HSL Semantic Tokens)

Hệ thống sử dụng bảng màu **Executive Navy Palette** kết hợp với Semantic CSS Variables:

```css
/* Core Brand & Executive Navy */
--primary: 222.2 47.4% 11.2%;          /* #0f172a - Slate 900 (Độ tin cậy, Sang trọng) */
--primary-foreground: 210 40% 98%;     /* #f8fafc */

--secondary: 210 40% 96.1%;           /* Slate 100 */
--secondary-foreground: 222.2 47.4% 11.2%;

--background: 0 0% 100%;              /* Nền chính */
--surface: 210 40% 98%;               /* Nền card / panel */
--surface-2: 214 32% 91%;             /* Nền hover, container con */

--muted: 210 40% 96.1%;
--muted-foreground: 215.4 16.3% 46.9%; /* Slate 500 */

--border: 214.3 31.8% 91.4%;          /* Slate 200 */
--input: 214.3 31.8% 91.4%;

/* Semantic Status Tokens */
--success: 142.1 76.2% 36.3%;         /* Emerald 600 (Hoàn thành, Active) */
--warning: 38 92% 50%;                 /* Amber 500 (Đang xử lý, Cảnh báo) */
--destructive: 0 84.2% 60.2%;         /* Rose 600 (Lỗi, Xóa, Quá hạn) */
--info: 199 89% 48%;                  /* Sky 500 (Thông tin, Hướng dẫn) */
```

* **Tuyệt đối không dùng hardcode hex** (`#ff0000`, `bg-[#123456]`). Luôn sử dụng Tailwind class ngữ nghĩa: `text-primary`, `bg-success/10 text-success`, `border-border`.

---

## 3. Hệ Thống Typography (Montserrat & Space Grotesk)

| Cấp bậc (Hierarchy) | Font Family | Size / Line-height | Weight | Ứng dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title** | Space Grotesk | `text-2xl sm:text-3xl` | Bold (700) | Tiêu đề trang chính |
| **Section Title** | Space Grotesk | `text-lg sm:text-xl` | SemiBold (600) | Tiêu đề Card, Bảng phân hệ |
| **Card / Modal Header** | Space Grotesk | `text-base` | Medium (500) | Tiêu đề Dialog, Tabs |
| **Body / Data Text** | Montserrat / DM Sans | `text-sm` (14px) | Regular / Medium | Văn bản, nhãn form, dữ liệu cell |
| **Captions / Index** | Montserrat | `text-xs` (12px) | Medium (500) | STT, Badge trạng thái, Timestamp |

* **Tabular Figures**: Mọi cột số liệu (tiền tệ, tiến độ %, số lượng) luôn sử dụng thuộc tính CSS `font-variant-numeric: tabular-nums` để các số thẳng hàng theo trục dọc.

---

## 4. Quy Chuẩn Bố Cục Màn Hình Danh Mục (Master Data & Catalog Standards)

Mỗi màn hình danh mục (Master Data, Thiết bị, Hợp đồng, Wiki Admin, Tuyển dụng) **BẮT BUỘC** tuân thủ cấu trúc 4 tầng chuẩn:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. PAGE HEADER: Title (Space Grotesk) + Breadcrumb + Global Status     │
├────────────────────────────────────────────────────────────────────────┤
│ 2. METRIC SUMMARY CARDS (Bento / Stat Strip): 3-4 cards thống kê nhanh │
├────────────────────────────────────────────────────────────────────────┤
│ 3. UNIFIED ACTION TOOLBAR (Một hàng duy nhất, nền bg-slate-50/50):     │
│    [🔍 Tìm kiếm max-w-sm] [Phòng ban ▾] [Trạng thái ▾] ── [Import] [Export] [➕ Thêm] │
├────────────────────────────────────────────────────────────────────────┤
│ 4. DATA TABLE:                                                         │
│    [STT] | [Mã/Tên chính] | [Phân loại] | [Trạng thái Toggle] | [Thao tác ▾] │
│    PAGINATION: [Số dòng/trang] [Hiển thị 1-10 / 250] [◀ 1 2 3 ▶]       │
└────────────────────────────────────────────────────────────────────────┘
```

### Quy tắc Vàng cho Danh mục (Non-negotiable Rules):
1. **Cột STT (Số Thứ Tự)**: Luôn ở vị trí đầu tiên, tính động: `((currentPage - 1) * pageSize) + idx + 1`, chiều rộng cố định `50px - 60px`.
2. **Cụm Hành động (Thao tác)**: Không trải dài 4-5 nút text/icon gây vỡ hàng. Giữ duy nhất **1 nút chính** (Sửa/Xem), các hành động phụ (Xóa, Phân quyền, In tem, Gửi mail) gom vào `DropdownMenu` với `MoreVertical`.
3. **Thanh Toolbar Gọn gàng (Single Row)**: 
   - Container: `bg-slate-50/50 dark:bg-slate-900/20 border border-slate-200/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3`.
   - Tìm kiếm bên trái (`max-w-xs sm:max-w-sm`), nút thêm/xuất bên phải.
   - Chiều cao đồng bộ `h-9` hoặc `h-8` cho tất cả inputs và buttons.
4. **Bộ chọn Động (Searchable Combobox)**: Tuyệt đối không dùng `<Select>` tĩnh khi danh sách > 10 items (Nhân viên, Phòng ban, Máy tính). Sử dụng `Popover + Command` (Combobox) để hỗ trợ gõ tìm kiếm tức thì.
5. **Đồng bộ Bo Góc (Border-radius)**: Toàn bộ inputs, select triggers, nút bấm trong cùng dialog/form chia sẻ chung: `rounded-lg` (`calc(var(--theme-border-radius, 0.75rem) * 0.5)`).

---

## 5. Thư Viện Thành Phần & Component Registry (Shadcn + Lucide)

* **Nền tảng**: Sử dụng `@/components/ui/*` từ Shadcn UI.
* **Icons**: Sử dụng `lucide-react` kích thước chuẩn:
  - Nút bấm / Toolbar: `w-4 h-4` hoặc `w-3.5 h-3.5`
  - Stat Card / Menu Header: `w-5 h-5`
* **Hiệu ứng & Transition**:
  - Hover hàng: `hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors`
  - Dialog / Drawer: Mở mượt mà với `fade-in-50 zoom-in-95`.

---

## 6. Tiêu Chuẩn In Ấn & Xuất Tài Liệu (A4 / Word Export)
* Tuyệt đối không dùng static font size hoặc static font family.
* Luôn gọi `getPrintTheme()` từ `@/utils/printTheme` để tự động co giãn tỷ lệ font (Montserrat vs Times New Roman).
* Luôn nhúng `<link rel="stylesheet" href="...Montserrat...">` vào header khi xuất blob file Word `.doc/.docx`.
