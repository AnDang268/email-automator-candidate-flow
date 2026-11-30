# Workspace Rules - AI Agent Development & Quality Standards

> **Mục đích**: File quy tắc chung cho toàn bộ AI Coding Agents (Claude Code, Cursor, Antigravity, GitHub Copilot) khi làm việc trên dự án này.

---

## 1. Nguyên Tắc Cốt Lõi (Core Principles)

1. **Structure First, Code Second**: Luôn kiểm tra cấu trúc thư mục hiện hữu trước khi tạo file mới. Tuyệt đối không tạo file tùy tiện ở thư mục gốc.
2. **Zero Hardcoding**: Tuyệt đối không hardcode ID, URL, danh sách tùy chọn, hoặc các tỷ lệ tiến độ trong giao diện. Tất cả cấu hình động phải được quản lý qua API/Database.
3. **Narrow Try/Catch & Error Handling**: Mọi thao tác bất đồng bộ (gọi API, xử lý file, truy vấn DB) đều phải được bọc trong khối try/catch rõ ràng, có thông báo toast thân thiện, không bao giờ nuốt lỗi im lặng.
4. **Type Safety & No Any**: 100% mã nguồn TypeScript phải có định nghĩa kiểu rõ ràng. Không dùng kiểu `any`.

---

## 2. Tiêu Chuẩn Giao Diện & Trải Nghiệm (UI/UX Standards)

1. **Bảng Dữ Liệu (Data Tables)**:
   - Luôn có cột **STT (Số thứ tự)** động: `((currentPage - 1) * pageSize) + index + 1`.
   - **Thao tác (Actions)**: Chỉ giữ tối đa 1 nút chính (Xem/Sửa). Gom toàn bộ hành động phụ (Xóa, Đổi trạng thái, Xuất báo cáo...) vào `DropdownMenu` với icon `MoreVertical`.
   - Nút bật/tắt (Switch active) đặt trực tiếp ở cột Trạng thái, không nhét vào cột Thao tác.
2. **Thanh Công Cụ (Toolbar)**:
   - Đồng bộ chiều cao (thường là `h-8` hoặc `h-9` cho compact view), cùng font size (`text-xs` hoặc `text-sm`).
   - Gom cụm tìm kiếm & bộ lọc ở bên trái (giới hạn `max-w-md` để tránh kéo giãn màn hình), các nút hành động (Thêm mới, Import, Export, Refresh) ở bên phải.
   - Không lồng viền (tránh double borders).
3. **Form & Inputs**:
   - Tất cả input, select, textarea, button combobox phải có **cùng border-radius** (đồng bộ bo góc).
   - Với danh sách động hoặc dữ liệu dài (> 10 items): Luôn dùng **Searchable Combobox** (Popover + Command) thay vì `<Select>` tĩnh để hỗ trợ gõ tìm kiếm nhanh.

---

## 3. Kiến Trúc Bảo Mật & Phân Quyền (Security & Access Control)

1. **Frontend không bao giờ lưu trữ Secret Keys**: Tuyệt đối không nhúng `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `SMTP_PASSWORD` vào frontend. Mọi tác vụ nhạy cảm phải thông qua Backend API/Proxy.
2. **Database Row Level Security (RLS)**: Mọi bảng dữ liệu trong PostgreSQL/Supabase đều phải được kích hoạt RLS. Truy vấn từ Client dùng `anon_key` kết hợp JWT Auth.
3. **SQL Migrations**: Không chỉnh sửa cấu trúc bảng trực tiếp trên Database Dashboard. Mọi thay đổi schema phải được ghi nhận dưới dạng file script migration có đánh số thứ tự trong thư mục `migrations/`.

---

## 4. Tương Thích & Quy Trình Git

- Mỗi lần tạo tính năng mới hoặc sửa lỗi, phải xác minh tính tương thích ngược với các phân hệ hiện có.
- Dọn dẹp các file rác, file log kiểm thử trước khi commit mã nguồn.
