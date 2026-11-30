# 🎨 Cẩm Nang Fix Bug UI/UX & Danh Mục Thư Viện Chuẩn (Standard Tech Stack)

> **Mục tiêu**: Hướng dẫn chi tiết cách phát hiện và sửa nhanh các lỗi UI/UX thường gặp, đồng thời cung cấp trọn bộ câu lệnh cài đặt các thư viện chuẩn cho dự án mới.

---

## 🛠️ PHẦN 1: CẨM NANG FIX BUG UI/UX THỰC CHIẾN (TOP 9 LỖI & CÁCH SỬA)

### 1. Lỗi vỡ giao diện / Cuộn ngang ngoài ý muốn trên Mobile (Horizontal Overflow Bug)
* **Hiện tượng**: Màn hình điện thoại có thể bị kéo ngang, xuất hiện khoảng trắng thừa ở lề phải do bảng dữ liệu hoặc form quá rộng.
* **Cách sửa chuẩn**:
  - Không bao giờ để `table` trần mà phải bọc trong container có thanh cuộn ngang cục bộ:
    ```tsx
    <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
      <Table className="min-w-[650px] w-full">...</Table>
    </div>
    ```
  - Bọc trang trong container giới hạn chiều ngang chuẩn Vercel:
    ```tsx
    <div className="max-w-[1170px] mx-auto px-4 sm:px-6 w-full overflow-hidden">
    ```

### 2. Lỗi dãn hàng bảng dữ liệu do nhồi nhét nút Thao tác (Table Actions Wrap Bug)
* **Hiện tượng**: Cột "Thao tác" đặt một loạt nút (Sửa, Xem, Xóa, Đổi mật khẩu, Gửi mail...) khiến ô bị ép xuống dòng, đẩy chiều cao hàng lên gấp đôi gấp ba.
* **Cách sửa chuẩn**:
  - Chỉ để tối đa **1 nút chính** (vd: Sửa hoặc Xem).
  - Gom toàn bộ các tác vụ còn lại vào `DropdownMenu` với icon `MoreVertical`:
    ```tsx
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="sm" onClick={() => handleEdit(row)}>Sửa</Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => handleSendEmail(row)}>Gửi Email</DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleReset(row)}>Cấp lại mật khẩu</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(row)}>Xóa</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    ```

### 3. Lỗi tính sai Số thứ tự (STT) khi chuyển trang
* **Hiện tượng**: Sang trang 2, 3 nhưng số thứ tự vẫn bắt đầu từ 1, 2, 3.
* **Cách sửa chuẩn**:
  - Sử dụng công thức tính STT động:
    ```tsx
    const stt = ((currentPage - 1) * pageSize) + index + 1;
    ```
  - Khóa độ rộng cột STT cố định (`w-[55px] text-center font-medium text-slate-500`).

### 4. Lỗi thanh công cụ lệch hàng & Lồng viền kép (Double Border Toolbar Bug)
* **Hiện tượng**: Input tìm kiếm quá dài, các nút Thêm, Import, Export có chiều cao cọc cạch (`h-10` lẫn `h-8`), nút Import/Export bị bọc trong khung viền lồng khung viền.
* **Cách sửa chuẩn**:
  - Đặt toàn bộ trong 1 container duy nhất: `bg-slate-50/50 border border-slate-200/60 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3`.
  - Khống chế chiều rộng tìm kiếm: `max-w-md w-full sm:w-auto`.
  - Ép toàn bộ nút chia sẻ cùng chiều cao `h-8` hoặc `h-9` và cùng border-radius.

### 5. Lỗi không đồng bộ bo góc Form (Mismatched Border-Radius)
* **Hiện tượng**: Input hình chữ nhật sắc cạnh (`rounded-md`), nhưng nút Select hoặc Combobox lại bo tròn tít (`rounded-full` hoặc `rounded-xl`).
* **Cách sửa chuẩn**:
  - Thiết lập class CSS đồng bộ trong file stylesheet gốc:
    ```css
    .form-theme-root input,
    .form-theme-root select,
    .form-theme-root textarea,
    .form-theme-root button[role="combobox"] {
      border-radius: 0.5rem !important; /* hoặc var(--radius) */
    }
    ```

### 6. Lỗi Dropdown tĩnh không tìm kiếm được (Unsearchable Long List)
* **Hiện tượng**: Danh sách nhân viên, phòng ban, hoặc thiết bị dài hàng trăm dòng nhưng dùng `<Select>` thường, người dùng phải cuộn mỏi tay.
* **Cách sửa chuẩn**:
  - Chuyển sang dùng **Searchable Combobox** kết hợp giữa `Popover` và `Command` (`cmdk`):
    ```tsx
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" className="w-full justify-between">
          {value ? items.find((i) => i.id === value)?.name : "Chọn nhân sự..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput placeholder="Gõ tên hoặc email để tìm..." />
          <CommandEmpty>Không tìm thấy.</CommandEmpty>
          <CommandGroup>
            {items.map((item) => (
              <CommandItem key={item.id} onSelect={() => { setValue(item.id); setOpen(false); }}>
                {item.name}
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
    ```

### 7. Lỗi Hộp thoại (Dialog) bị tràn trên Mobile
* **Hiện tượng**: Dialog mở ra trên điện thoại bị tràn mép, khó bấm nút Lưu/Hủy bằng ngón tay cái.
* **Cách sửa chuẩn**:
  - Dùng kỹ thuật **Responsive Dialog**: Trên Desktop là Modal căn giữa, trên Mobile là Bottom Sheet (Drawer kéo từ dưới lên) sử dụng thư viện `vaul`.

### 8. Lỗi Số liệu bị thụt thò không thẳng hàng theo trục dọc
* **Hiện tượng**: Cột doanh thu, tiền tệ, số lượng hiển thị số 1 hẹp hơn số 8 nên các hàng bị zíc-zắc.
* **Cách sửa chuẩn**:
  - Thêm class CSS hoặc thuộc tính: `font-mono tabular-nums text-right`.

### 9. Lỗi Font chữ khi xuất file PDF / Word / Bản In A4
* **Hiện tượng**: Giao diện dùng font Montserrat rất đẹp nhưng khi xuất Word/PDF bị lỗi ô vuông hoặc font rơi về Times New Roman thu nhỏ làm vỡ trang in.
* **Cách sửa chuẩn**:
  - Co-scaling tỷ lệ kích thước: Nếu font là Times New Roman tiêu đề là `13pt`, thì Montserrat phải scale lên `11pt` để tỷ lệ hiển thị cân xứng.
  - Khi xuất HTML sang Word (`.docx`), luôn nhúng thẻ `<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&display=swap" rel="stylesheet">` vào thẻ `<head>`.

---

## 📦 PHẦN 2: BỘ THƯ VIỆN CHUẨN CẦN CÀI ĐẶT (TECH STACK DEPENDENCIES)

Chỉ cần chạy lệnh sau tại thư mục dự án mới để cài đặt toàn bộ hệ thống thư viện chuẩn:

### 1. Cài đặt Core UI & Tailwind + Radix Primitives
```bash
npm install @radix-ui/react-accordion @radix-ui/react-alert-dialog @radix-ui/react-avatar @radix-ui/react-checkbox @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-label @radix-ui/react-popover @radix-ui/react-select @radix-ui/react-separator @radix-ui/react-slot @radix-ui/react-switch @radix-ui/react-tabs @radix-ui/react-tooltip lucide-react class-variance-authority clsx tailwind-merge cmdk vaul
```

### 2. Cài đặt Quản Lý State, Form & Toast Thông Báo
```bash
npm install @tanstack/react-query react-hook-form zod @hookform/resolvers sonner date-fns
```

### 3. Cài đặt Xử Lý Dữ Liệu, Biểu Đồ & Xuất Báo Cáo
```bash
npm install recharts jspdf html2canvas xlsx papaparse
```

### 4. Cài đặt AI SDK & Trình Soạn Thảo (Tùy chọn theo dự án)
```bash
# Cho ứng dụng có tính năng AI
npm install @google/generative-ai @anthropic-ai/sdk openai ai

# Cho ứng dụng có soạn thảo văn bản phong phú
npm install @tiptap/react @tiptap/starter-kit dompurify
```

### 5. Cài đặt Dev & Visual Testing Tooling
```bash
npm install -D tailwindcss postcss autoprefixer typescript @types/node backstopjs @lhci/cli
```

---

## 🌐 PHẦN 3: CÁC REPOSITORIES LIÊN QUAN CẦN THAM KHẢO

| Tên Repository / Nền tảng | Địa chỉ chính thức | Ứng dụng cụ thể |
|---|---|---|
| **Shadcn/UI** | `https://ui.shadcn.com` | Kho component gốc (Button, Dialog, Table, Combobox). |
| **Radix Primitives** | `https://www.radix-ui.com` | Lõi xử lý accessibility (phím mũi tên, ESC, focus trap). |
| **CMDK (Paco Coursey)** | `https://github.com/pacocoursey/cmdk` | Lõi xây dựng Searchable Combobox và Command Palette. |
| **Vaul (Emil Kowalski)** | `https://github.com/emilkowalski/vaul` | Drawer / Bottom sheet mượt mà chuẩn iOS/Android. |
| **TanStack Query** | `https://tanstack.com/query` | Đồng bộ dữ liệu máy chủ, caching, tự làm mới tự động. |
| **Sonner (Emil Kowalski)** | `https://sonner.emilkowal.ski` | Thư viện Toast thông báo người dùng đẹp nhất cho React. |
| **Capacitor** | `https://capacitorjs.com` | Đóng gói Web React thành ứng dụng di động Android/iOS. |
| **Graphify** | CLI & AST Analyzer | Công cụ lập bản đồ tri thức mã nguồn cho AI Agents. |
