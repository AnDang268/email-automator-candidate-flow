---
name: qr-generation
description: Hướng dẫn quản lý, thiết lập và in ấn tem nhãn mã QR trong hệ thống.
---

# Hướng dẫn Kỹ thuật & Nghiệp vụ: Tính năng In Tem mã QR

Tài liệu này cung cấp hướng dẫn toàn diện về hệ thống in tem mã QR (QR Label Printing) trong dự án, bao gồm kiến trúc dữ liệu, cấu hình kích thước tem, cơ chế xem trước thời gian thực (Live Preview) và in ấn hàng loạt.

## 1. Giới thiệu Tính năng
Hệ thống cho phép người dùng in tem nhãn QR hàng loạt cho sản phẩm hoặc tài sản kho. Người dùng có thể tùy chỉnh kích thước tem, cỡ chữ hiển thị, khoảng cách biên, kích thước mã QR và căn lề. Hệ thống hỗ trợ 2 hình thức xuất đầu ra:
1. **In trực tiếp từ Trình duyệt (Browser Print)**: Sử dụng bố cục CSS `@media print` tối ưu hóa cho máy in mã vạch (ví dụ: dòng máy in nhiệt XPrinter).
2. **Tải tệp PDF**: Sử dụng thư viện `jsPDF` xuất file PDF với kích thước tem và cỡ chữ được cấu hình tương ứng.

---

## 2. Kiến trúc Dữ liệu

### Bảng Cơ sở dữ liệu: `printing_templates`
Lưu trữ các mẫu cấu hình in tem nhãn QR. Các cột chính:
* `id` (UUID): Khóa chính.
* `name` (TEXT): Tên mẫu tem (ví dụ: `50x50mm Double Label`).
* `label_width` (INTEGER): Chiều rộng tem (mm).
* `label_height` (INTEGER): Chiều cao tem (mm).
* `paper_width` (TEXT): Chiều rộng khổ giấy in (ví dụ: `105mm` cho máy in nhiệt, `A4` cho máy in laser, hoặc `auto`).
* `content_fields` (TEXT[]): Danh sách các trường được mã hóa bên trong mã QR (ví dụ: `['sku', 'lot_no']`).
* `display_fields` (TEXT[]): Danh sách các trường hiển thị dạng chữ phía dưới mã QR (ví dụ: `['product_name', 'lot_no']`).
* `margin_top` / `margin_bottom` (INTEGER): Khoảng lề trên/dưới của tem (mm).
* `horizontal_gap` / `vertical_gap` (INTEGER): Khoảng cách ngang/dọc giữa các tem (mm).
* `qr_size` (INTEGER): Kích thước mã QR (mm).
* `vertical_align` (TEXT): Căn chỉnh theo chiều dọc (`start`, `center`, `end`).
* `text_align` (TEXT): Căn lề chữ (`left`, `center`, `right`).
* `font_size_scale` (NUMERIC): Tỷ lệ cỡ chữ tổng thể (ví dụ: `1.0`, `1.2`).
* `display_text_font_size` (INTEGER): Cỡ chữ cơ sở cho phần văn bản hiển thị dưới mã QR (px).
* `max_lines` (INTEGER): Số dòng tối đa hiển thị cho tên sản phẩm để tránh tràn nhãn.
* `is_system` (BOOLEAN): Đánh dấu mẫu tem hệ thống (mặc định không cho phép người dùng sửa/xóa trực tiếp).

---

## 3. Quy trình Thiết lập & Căn chỉnh Tem

Để cấu hình và in ấn tem nhãn mà không bị tràn hay lỗi bố cục, hãy tuân thủ các bước sau:

### Bước 1: Mở Bảng thiết lập
* Vào trang **In Tem QR Hàng Loạt** (`/bulk-printing` hoặc qua sidebar).
* Nhấn nút **Thiết lập** (Settings Icon) ở góc trên bên phải để mở cửa sổ **QR Generation Settings**.

### Bước 2: Thiết lập Kích thước Vật lý (Layout & Dimensions)
* **Label Width** & **Label Height**: Điền đúng kích thước thực tế của con tem (ví dụ: tem vuông `50mm x 50mm`).
* **Paper Width**: Chọn khổ giấy. Nếu dùng máy in tem nhiệt chuyên dụng cuộn liên tục, hãy chọn khổ giấy bằng chiều rộng cuộn tem (thường là `105mm` hoặc `auto`). Nếu dùng giấy decal A4, chọn `A4`.
* **Margins & Gaps**: Căn chỉnh lề trên/dưới (`Top Margin`/`Bottom Margin`) và khoảng cách giữa các con tem (`Horizontal Gap`/`Vertical Gap`) để khớp với khe hở cuộn nhãn decal.

### Bước 3: Định dạng Nội dung và Cỡ chữ (Styling & Balance)
* **QR Code Size**: Điều chỉnh thanh trượt kích thước mã QR (từ `15mm` đến `45mm`). Đảm bảo mã QR không đè lên phần chữ bên dưới.
* **Display Font Size**: Điều chỉnh thanh trượt cỡ chữ hiển thị (từ `6px` đến `16px`).
* **Text Alignment**: Căn lề cho toàn bộ chữ ở dưới nhãn (Trái, Giữa, Phải).
* **Vertical Alignment**: Căn chỉnh dọc toàn bộ nội dung của con tem (Lên trên, Ở giữa, Xuống dưới).
* **Live Preview**: Hãy quan sát khung **Xem trước trực tiếp (Live Preview)** ở cột bên phải. Con tem mô phỏng sẽ thay đổi kích thước và bố cục ngay lập tức khi bạn chỉnh thanh trượt. 
  * *Lưu ý*: Nếu chữ bị cắt ngang hoặc xuất hiện dấu `...` (do vượt quá số dòng tối đa `max_lines`), hãy giảm **Display Font Size** hoặc tăng **Label Height**.

### Bước 4: Lưu Mẫu tem (Presets)
* Nếu muốn lưu cấu hình hiện tại để dùng lại sau này, nhấn **Save New Template**, điền tên mẫu tem và xác nhận.
* Nhấn **Save & Close** để áp dụng cấu hình.

---

## 4. Hướng dẫn In ấn thực tế (Browser Print)

Khi thực hiện in tem từ trình duyệt (nhấn **Print**):
1. **Khổ giấy (Paper Size)**: Chọn đúng kích thước tương ứng khổ giấy của bạn (ví dụ: máy in XPrinter chọn `User Defined` hoặc kích thước nhãn tương ứng).
2. **Lề (Margins)**: Thiết lập **Margins: None** (Không có lề) trong hộp thoại in của Chrome/Edge để tránh lệch biên do trình duyệt tự động chừa lề.
3. **Tỷ lệ (Scale)**: Thiết lập **Scale: Default** hoặc **100%**. Tránh chọn *Fit to page* vì sẽ làm sai lệch kích thước vật lý (mm) đã cấu hình.

---

## 5. Xử lý sự cố (Troubleshooting)

* **Hiện tượng chữ đè lên mã QR**: Do `QR Code Size` quá lớn hoặc `Top Margin` quá cao. Hãy giảm kích thước QR code hoặc tăng chiều cao nhãn.
* **Chữ bị mất hoặc hiện dấu `...`**: Nội dung chữ quá dài so với không gian còn lại ở đáy con tem. Giảm `Display Font Size`, giảm `max_lines` (nếu chỉ cần hiển thị ngắn gọn), hoặc tắt bớt các trường không cần thiết trong danh sách trường hiển thị (Display Text).
* **Mẫu in bị lệch biên sau mỗi con tem**: Đảm bảo khoảng cách `Vertical Gap` và `Margins` được khai báo chính xác tương ứng cuộn tem thực tế. Đảm bảo máy in đã được hiệu chuẩn (Calibrate) nhận dạng đúng khoảng cách nhãn nhạy sáng (gap sensor).
