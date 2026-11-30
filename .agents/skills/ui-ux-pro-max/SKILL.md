---
name: ui-ux-pro-max
description: "Chuyên gia phân tích, thiết kế và tối ưu hoá giao diện người dùng (UI/UX Senior Specialist). Tự động kiểm toán visual hierarchy, bố cục dàn trang, mật độ thông tin, thiết kế hệ thống màn hình danh mục (Master Data / Catalog), thanh công cụ gom cụm, chuẩn hóa Shadcn/Tailwind/Lucide, và đảm bảo hiển thị hoàn hảo trên cả Desktop và Android Mobile App (Capacitor)."
---

# UI/UX Pro Max Skill - Phân Tích & Thiết Kế Giao Diện Chuẩn Senior

Skill này cung cấp phương pháp luận và bộ công cụ tự động để AI Agent phân tích, thiết kế và tái cấu trúc các màn hình giao diện trong dự án, đảm bảo tuân thủ tuyệt đối [DESIGN.md](../../../DESIGN.md).

---

## 1. Quy Trình Thiết Kế & Code UI 3 Nhịp (3-Phase Execution)

Mỗi khi người dùng yêu cầu tạo mới hoặc sửa một màn hình giao diện, Agent **BẮT BUỘC** thực hiện theo 3 nhịp:

### Nhịp 1: Khóa Chuẩn (Lock Standards & Heuristic Analysis)
* Đọc [DESIGN.md](../../../DESIGN.md) để lấy bảng màu Semantic Tokens, font chữ (Space Grotesk + Montserrat), tỷ lệ bo góc.
* Phân tích cấu trúc phân cấp thị giác (Visual Hierarchy):
  - Đâu là thông tin chính (Primary focus - tên, mã, trạng thái quan trọng)?
  - Đâu là thông tin phụ (Secondary focus - ngày tạo, ghi chú)?
  - Đâu là các chỉ số tóm tắt (KPI Metric Cards) cần đưa lên đầu trang?

### Nhịp 2: Dựng Khung (Scaffolding with Shadcn & 8pt Grid)
* Sử dụng các component chuẩn từ `@/components/ui/` (Card, Table, Dialog, DropdownMenu, Button, Input, Badge, Popover, Command).
* Dựng layout 4 tầng chuẩn:
  1. **Page Header**
  2. **Stat Summary Cards** (Bento Grid)
  3. **Unified Action Toolbar** (Container `bg-slate-50/50`, single row, tìm kiếm bên trái, nút hành động bên phải)
  4. **Data Table** (Cột STT đầu tiên, toggle trạng thái ngay tại cột, nút thao tác gom vào Dropdown `MoreVertical`)

### Nhịp 3: Nâng Cấp & Kiểm Thử Responsive (Polish & Responsiveness)
* Tinh chỉnh micro-interactions: hiệu ứng hover, loading skeletons (`PageLoading`, `Skeleton`), empty states khi không có dữ liệu.
* Đảm bảo hiển thị hoàn hảo trên mobile:
  - Bảng tự động scroll ngang (`overflow-x-auto`) không làm vỡ trang.
  - Toolbar chuyển từ hàng ngang (`flex-row`) sang dạng xếp tầng gọn gàng trên mobile (`flex-col sm:flex-row`).
  - Hỗ trợ tốt cho ứng dụng Android Native (Capacitor).

---

## 2. Checklist Kiểm Toán Giao Diện Danh Mục (Master Data Heuristic Checklist)

Khi kiểm tra bất kỳ màn hình danh mục hoặc bảng dữ liệu nào, rà soát theo 7 tiêu chí:

| STT | Tiêu chí Kiểm toán | Yêu cầu Đạt | Điểm trừ nếu vi phạm |
| :---: | :--- | :--- | :--- |
| **1** | **Cột STT (Index)** | Có cột STT tính động `((page-1)*size)+idx+1`, width 50-60px | Thiếu STT, hoặc STT hardcode |
| **2** | **Thanh Toolbar** | Gom thành 1 hàng duy nhất (`bg-slate-50/50 rounded-xl p-3`), chiều cao đồng bộ `h-9` | Xếp 2-3 hàng rời rạc, thừa khoảng trắng |
| **3** | **Cụm Hành động** | 1 nút chính (Sửa) + Dropdown `MoreVertical` cho hành động phụ | Dàn trải 4-5 nút text/icon gây vỡ hàng |
| **4** | **Trạng thái (Toggle)** | Switch nằm trực tiếp trong cột Trạng thái kèm Badge màu | Đặt switch vào cột thao tác hoặc thiếu màu ngữ nghĩa |
| **5** | **Tìm kiếm Động** | Dùng Searchable Combobox (`Popover + Command`) cho danh sách động | Dùng `<Select>` tĩnh bắt cuộn tìm thủ công |
| **6** | **Bo góc Đồng bộ** | Tất cả input, button, select trigger cùng 1 radius (`rounded-lg`) | Nút thì tròn xoe (`rounded-full`), ô nhập thì vuông vức |
| **7** | **Mật độ Thông tin** | Padding vừa phải (`py-3 px-4`), không quá chật chội cũng không quá thưa thớt | Dòng table quá cao do bọc nút bừa bãi |

---

## 3. Mẫu Khung Mã Nguồn Chuẩn (Golden Reference Template)

```tsx
import React, { useState } from "react";
import { Plus, Search, Filter, MoreVertical, Edit2, Trash2, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function CatalogStandardLayout() {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  return (
    <div className="space-y-6 p-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 dark:text-slate-100 tracking-tight">
            Quản lý Danh mục
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Quản lý và thiết lập cấu hình danh mục dữ liệu dùng chung toàn hệ thống.
          </p>
        </div>
        <Button className="h-9 gap-2 shadow-sm">
          <Plus className="w-4 h-4" /> Thêm mới
        </Button>
      </div>

      {/* 2. Unified Toolbar */}
      <div className="bg-slate-50/60 dark:bg-slate-900/20 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5 flex-1 min-w-[260px] max-w-sm">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm danh mục..."
              className="pl-9 h-9 text-xs sm:text-sm bg-white dark:bg-slate-950 rounded-lg"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs rounded-lg">
            <Upload className="w-3.5 h-3.5" /> Import
          </Button>
          <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs rounded-lg">
            <Download className="w-3.5 h-3.5" /> Export
          </Button>
        </div>
      </div>

      {/* 3. Data Table */}
      <div className="bg-white dark:bg-slate-950 border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-border text-xs font-semibold text-muted-foreground uppercase">
              <tr>
                <th className="py-3 px-4 w-[60px] text-center font-mono">STT</th>
                <th className="py-3 px-4">Tên danh mục</th>
                <th className="py-3 px-4">Mã tham chiếu</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4 w-[100px] text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {/* Dynamic rows */}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
```

---

## 4. Bộ Quy Tắc Phòng Ngừa Lỗi UI/UX (Defensive UI Engineering & Anti-Bug Checklist)

Để đảm bảo không bao giờ gặp lại các lỗi như **cuộn 2 lần (double scrollbar)**, **vỡ khung dialog**, hay **nút bấm đè lên nhau**, Agent bắt buộc phải kiểm tra 6 nguyên tắc phòng vệ CSS sau:

### 1. Kiến Trúc Cuộn Đơn Duy Nhất (Single Scroll Container Rule)
* **Tuyệt đối không lồng 2 cấp `overflow-y: auto`** trong cùng một Modal/Dialog.
* **Nguyên tắc phân tầng**:
  - Container ngoài (`DialogContent`): Phải luôn luôn mang thuộc tính `overflow-hidden flex flex-col`.
  - Header & Footer (Nút Hủy / Lưu): Mang thuộc tính `shrink-0 bg-background` để luôn được ghim cố định ở 2 đầu.
  - Phần thân Form (Body Content): Là **nơi duy nhất** được phép có `flex-1 min-h-0 overflow-y-auto`.

### 2. Chiều Cao Động Thay Vì Ép Cứng Pixel (Dynamic Viewport Sizing)
* **Không dùng pixel cố định cho chiều cao cuộn** (tránh `max-height: 300px` hay `max-height: 400px` làm form ngắn cũng bị hiện scrollbar giả).
* **Chuẩn tính toán**: Sử dụng `max-h-[85vh]` hoặc `calc(85vh - [chiều_cao_header_footer])` để khung tự động co giãn theo mọi kích thước màn hình người dùng (từ laptop 13-inch đến màn hình 4K).

### 3. Nguyên Tắc Chiều Rộng Theo Ngữ Cảnh (Content-Driven Modal Widths)
* **Form đơn giản (3-5 trường)**: Dùng `sm:max-w-md` (448px) hoặc `sm:max-w-lg` (512px). Tuyệt đối không để `800px` gây loãng và trống hoác.
* **Form trung bình (6-10 trường)**: Dùng `sm:max-w-xl` (576px) hoặc `sm:max-w-2xl` (672px).
* **Form phức tạp / Bảng xem trước**: Dùng `sm:max-w-4xl` hoặc `max-w-5xl`.
* **An toàn Mobile**: Bắt buộc kèm `w-full max-w-[95vw]` để tránh tràn viền trên thiết bị di động (Android Native Capacitor).

### 4. Triệt Tiêu CSS Toàn Cục Tranh Chấp (Global Override Guard)
* Không dùng `!important` trên các selector thẻ chung như `[role="dialog"] { padding: 32px !important; overflow-y: auto; }` vì sẽ phá vỡ toàn bộ cấu trúc Dialog con của hệ thống.
* Sử dụng CSS Modules hoặc Tailwind class cục bộ trực tiếp trên component.

### 5. Quy Tắc Bo Góc Đồng Nhất (Border-Radius Harmony)
* Mọi form control (`Input`, `SelectTrigger`, `Button`, `Card`) trong cùng một Dialog bắt buộc cùng mang `rounded-lg` (hoặc `rounded-xl`).
* Tránh trường hợp nút bấm hình viên thuốc (`rounded-full`) trong khi ô nhập liệu lại vuông sắc cạnh (`rounded-none`).

### 6. Màu Sắc Ngữ Nghĩa & Trạng Thái Trực Quan (Semantic Feedback)
* Nút Lưu (Submit) bắt buộc dùng màu chủ đạo hệ thống `bg-primary text-primary-foreground`. Không được dùng màu đỏ (`destructive`) cho hành động lưu dữ liệu.
* Nút Hủy (Cancel) dùng `variant="outline"`.
* Switch bật/tắt trạng thái luôn phải có nhãn giải thích trạng thái hiện tại (VD: *"Đang cho phép sử dụng"* vs *"Đang tạm ngừng"*).
