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

- `id` (UUID): Khóa chính.
- `name` (TEXT): Tên mẫu tem (ví dụ: `50x50mm Double Label`).
- `label_width` (INTEGER): Chiều rộng tem (mm).
- `label_height` (INTEGER): Chiều cao tem (mm).
- `paper_width` (TEXT): Chiều rộng khổ giấy in (ví dụ: `105mm` cho máy in nhiệt, `A4` cho máy in laser, hoặc `auto`).
- `content_fields` (TEXT[]): Danh sách các trường được mã hóa bên trong mã QR (ví dụ: `['sku', 'lot_no']`).
- `display_fields` (TEXT[]): Danh sách các trường hiển thị dạng chữ phía dưới mã QR (ví dụ: `['product_name', 'lot_no']`).
- `margin_top` / `margin_bottom` (INTEGER): Khoảng lề trên/dưới của tem (mm).
- `horizontal_gap` / `vertical_gap` (INTEGER): Khoảng cách ngang/dọc giữa các tem (mm).
- `qr_size` (INTEGER): Kích thước mã QR (mm).
- `vertical_align` (TEXT): Căn chỉnh theo chiều dọc (`start`, `center`, `end`).
- `text_align` (TEXT): Căn lề chữ (`left`, `center`, `right`).
- `font_size_scale` (NUMERIC): Tỷ lệ cỡ chữ tổng thể (ví dụ: `1.0`, `1.2`).
- `display_text_font_size` (INTEGER): Cỡ chữ cơ sở cho phần văn bản hiển thị dưới mã QR (px).
- `max_lines` (INTEGER): Số dòng tối đa hiển thị cho tên sản phẩm để tránh tràn nhãn.
- `is_system` (BOOLEAN): Đánh dấu mẫu tem hệ thống (mặc định không cho phép người dùng sửa/xóa trực tiếp).

---

## 3. Quy trình Thiết lập & Căn chỉnh Tem

Để cấu hình và in ấn tem nhãn mà không bị tràn hay lỗi bố cục, hãy tuân thủ các bước sau:

### Bước 1: Mở Bảng thiết lập

- Vào trang **In Tem QR Hàng Loạt** (`/bulk-printing` hoặc qua sidebar).
- Nhấn nút **Thiết lập** (Settings Icon) ở góc trên bên phải để mở cửa sổ **QR Generation Settings**.

### Bước 2: Thiết lập Kích thước Vật lý (Layout & Dimensions)

- **Label Width** & **Label Height**: Điền đúng kích thước thực tế của con tem (ví dụ: tem vuông `50mm x 50mm`).
- **Paper Width**: Chọn khổ giấy. Nếu dùng máy in tem nhiệt chuyên dụng cuộn liên tục, hãy chọn khổ giấy bằng chiều rộng cuộn tem (thường là `105mm` hoặc `auto`). Nếu dùng giấy decal A4, chọn `A4`.
- **Margins & Gaps**: Căn chỉnh lề trên/dưới (`Top Margin`/`Bottom Margin`) và khoảng cách giữa các con tem (`Horizontal Gap`/`Vertical Gap`) để khớp với khe hở cuộn nhãn decal.

### Bước 3: Định dạng Nội dung và Cỡ chữ (Styling & Balance)

- **QR Code Size**: Điều chỉnh thanh trượt kích thước mã QR (từ `15mm` đến `45mm`). Đảm bảo mã QR không đè lên phần chữ bên dưới.
- **Display Font Size**: Điều chỉnh thanh trượt cỡ chữ hiển thị (từ `6px` đến `16px`).
- **Text Alignment**: Căn lề cho toàn bộ chữ ở dưới nhãn (Trái, Giữa, Phải).
- **Vertical Alignment**: Căn chỉnh dọc toàn bộ nội dung của con tem (Lên trên, Ở giữa, Xuống dưới).
- **Live Preview**: Hãy quan sát khung **Xem trước trực tiếp (Live Preview)** ở cột bên phải. Con tem mô phỏng sẽ thay đổi kích thước và bố cục ngay lập tức khi bạn chỉnh thanh trượt.
  - _Lưu ý_: Nếu chữ bị cắt ngang hoặc xuất hiện dấu `...` (do vượt quá số dòng tối đa `max_lines`), hãy giảm **Display Font Size** hoặc tăng **Label Height**.

### Bước 4: Lưu Mẫu tem (Presets)

- Nếu muốn lưu cấu hình hiện tại để dùng lại sau này, nhấn **Save New Template**, điền tên mẫu tem và xác nhận.
- Nhấn **Save & Close** để áp dụng cấu hình.

---

## 4. Hướng dẫn In ấn thực tế (Browser Print)

Khi thực hiện in tem từ trình duyệt (nhấn **Print**):

1. **Khổ giấy (Paper Size)**: Chọn đúng kích thước tương ứng khổ giấy của bạn (ví dụ: máy in XPrinter chọn `User Defined` hoặc kích thước nhãn tương ứng).
2. **Lề (Margins)**: Thiết lập **Margins: None** (Không có lề) trong hộp thoại in của Chrome/Edge để tránh lệch biên do trình duyệt tự động chừa lề.
3. **Tỷ lệ (Scale)**: Thiết lập **Scale: Default** hoặc **100%**. Tránh chọn _Fit to page_ vì sẽ làm sai lệch kích thước vật lý (mm) đã cấu hình.

---

## 5. Xử lý sự cố (Troubleshooting)

- **Hiện tượng chữ đè lên mã QR**: Do `QR Code Size` quá lớn hoặc `Top Margin` quá cao. Hãy giảm kích thước QR code hoặc tăng chiều cao nhãn.
- **Chữ bị mất hoặc hiện dấu `...`**: Nội dung chữ quá dài so với không gian còn lại ở đáy con tem. Giảm `Display Font Size`, giảm `max_lines` (nếu chỉ cần hiển thị ngắn gọn), hoặc tắt bớt các trường không cần thiết trong danh sách trường hiển thị (Display Text).
- **Mẫu in bị lệch biên sau mỗi con tem**: Đảm bảo khoảng cách `Vertical Gap` và `Margins` được khai báo chính xác tương ứng cuộn tem thực tế. Đảm bảo máy in đã được hiệu chuẩn (Calibrate) nhận dạng đúng khoảng cách nhãn nhạy sáng (gap sensor).

---

## 6. Câu hỏi làm rõ & Chi tiết Nghiệp vụ (Q&A)

### A. Luồng lấy dữ liệu in hàng loạt (Backend / Data Source)

1. **API/Stored Procedure nào được gọi**: Hệ thống hiện tại **không sử dụng** API hay Stored Procedure riêng biệt ở Backend để lấy sản phẩm cần in từ client. Thay vào đó, mã nguồn ở giao diện (Frontend) gọi trực tiếp truy vấn Supabase Client đối với bảng `printing_products` bằng cú pháp:
   `await supabase.from('printing_products').select('*').in('id', idsToFetch)`
2. **Input đầu vào**: Danh sách các ID của sản phẩm (`idsToFetch`), được thu thập từ:
   - Các sản phẩm được người dùng tích chọn bằng Checkbox trên giao diện (`selectedItems`).
   - Nếu người dùng không tích chọn nhãn nào, hệ thống tự động in tất cả sản phẩm đang hiển thị trên trang hiện tại có số lượng cần in > 0 (`print_qty > 0`).
     _Lưu ý_: Danh sách hiển thị ban đầu trên giao diện được lọc theo các điều kiện lọc (Từ khoá tìm kiếm `searchTerm`, nhóm sản phẩm `selectedGroup`, số lô `selectedLot`, nhà kho `selectedWarehouse`, ghi chú `selectedNote`, khoảng thời gian `fromDate`/`toDate`).
3. **Cấu trúc XML**: Dự án hiện tại **không sử dụng** định dạng XML hoặc cơ chế truyền XML cho tính năng in ấn này. Đây là hệ thống dựa trên Supabase (PostgreSQL), dữ liệu truyền nhận hoàn toàn qua định dạng JSON của REST API của PostgREST.
4. **SP trả về cho BE dạng gì**: Không dùng SP. Truy vấn Supabase trả về một danh sách (mảng JSON) chứa đầy đủ các cột của bảng `printing_products` (sku, lot_no, product_name, production_date, expiry_date, origin, po_number, packaging_spec, serial_no, v.v.). Frontend chỉ cần thực hiện một truy vấn duy nhất để có đủ dữ liệu render tem nhãn.
5. **Giới hạn số lượng tem**: Khổ hiển thị danh sách trên trang (Page Size) mặc định là `100` sản phẩm. Hiện tại không có giới hạn cứng chặn in trên UI, tuy lượng in sẽ phụ thuộc vào số lượng sản phẩm được tải và hiển thị hoặc được tick chọn (tối đa 100 sản phẩm một trang).

### B. Cấu trúc dữ liệu content_fields / display_fields

1. **Format JSON**: Hai cột này được định nghĩa là kiểu `TEXT[]` (Mảng văn bản) trong PostgreSQL (chứ không phải NVARCHAR của SQL Server, vì hệ thống chạy trên PostgreSQL của Supabase).
   - Dữ liệu trả về ở Frontend là một mảng chuỗi đơn giản: ví dụ `contentFields = ["sku", "lot_no"]` và `displayFields = ["product_name"]`.
2. **OPENJSON / Parsing**: Vì chạy trên PostgreSQL + Supabase, không sử dụng `OPENJSON` hay C#/.NET. Backend của Supabase (PostgREST) tự động chuyển đổi kiểu `text[]` (Array) của PostgreSQL thành mảng JSON (`string[]`) ở Frontend khi gọi SDK. Do đó, mã nguồn JavaScript/TypeScript đọc được luôn dạng mảng và không cần thực hiện `JSON.parse` thủ công.
3. **Định dạng nối trong QR**: Khi mã hóa dữ liệu vào mã QR, các giá trị của các trường trong `content_fields` được nối với nhau qua ký tự phân tách được cấu hình trong `qrConfig.separator` (mặc định là ký tự gạch đứng `|`):
   - Ví dụ: `sku|lot_no` (ví dụ: `SKU12345|LOT20260628`).
4. **Thứ tự render của display_fields**: Các trường hiển thị sẽ được render theo thứ tự trong mảng JSON của `display_fields`.
   - Tuy nhiên, trong mã nguồn render (`PrintLayoutXPrinter.tsx` và `LiveLabelPreview.tsx`), có một ngoại lệ: **Tên sản phẩm (`product_name`)** và **Số lô (`lot_no`)** được ưu tiên render trước (nếu có trong danh sách) với kiểu chữ riêng (đậm và to hơn), còn các trường khác trong mảng sẽ được duyệt qua bằng vòng lặp `.map(...)` và render phía dưới theo đúng thứ tự.

### C. Validate kích thước / layout tem

1. **Công thức/ràng buộc**: Hiện tại **chưa có công thức tự động chặn lưu** phía backend. Việc căn chỉnh kích thước, tránh tràn hoàn toàn dựa trên sự quan sát trực quan của người dùng thông qua khung **Live Preview** (cột bên phải) vừa được tích hợp vào Settings.
2. **Đề xuất quy tắc validate**:
   AI đề xuất quy tắc kiểm tra tổng chiều cao sử dụng thực tế không được vượt quá chiều cao nhãn vật lý để đưa vào kiểm tra (ở cả Frontend trước khi lưu và Backend nếu cần):
   $$\text{Height}_{\text{QR}} + \text{Margin}_{\text{Top}} + \text{Margin}_{\text{Bottom}} + \text{Padding} + \sum (\text{Lines} \times \text{LineHeight}) \le \text{Height}_{\text{Label}}$$
   Cụ thể quy đổi theo mm:
   - Chiều cao mã QR: `qrSize` (mm)
   - Lề trên và lề dưới: `marginTop` + `marginBottom` (mm)
   - Chiều cao phần văn bản: $\text{Số dòng} \times \frac{\text{Cỡ chữ (px)}}{3.78} \times 1.1$ (đổi từ px sang mm, với hệ số dòng 1.1).
     Tổng các giá trị này không được vượt quá `labelHeight`.
3. **Quan hệ giữa font_size_scale và display_text_font_size**:
   - `display_text_font_size` là **cỡ chữ cơ sở** tính bằng pixel (mặc định là 9px).
   - `font_size_scale` là **hệ số nhân** tổng thể (từ 0.7x đến 1.5x) tác động lên cả cỡ chữ cơ sở nhằm mục đích scale toàn bộ bố cục nhanh.
   - Cỡ chữ thực tế được tính bằng: $\text{fontSize} = \text{displayTextFontSize} \times \text{fontSizeScale} \times \text{autoShrink}$ (với `autoShrink = 0.9` nếu tên sản phẩm quá dài > 45 ký tự để tự động co lại tránh tràn). Cả UI Preview và PDF Export đều thống nhất dùng chung quy tắc tính toán này để đảm bảo bản in giống 100% bản xem trước.

### D. Xuất PDF (jsPDF) — vấn đề font Unicode tiếng Việt

1. **Font trong jsPDF**: jsPDF mặc định sử dụng các font tiêu chuẩn như `Helvetica` (không hỗ trợ đầy đủ tiếng Việt có dấu, sẽ bị lỗi hiển thị ô vuông hoặc mất ký tự có dấu khi in).
2. **Cách xử lý**: Để xuất tiếng Việt chuẩn xác trong jsPDF mà không bị lỗi hiển thị, dự án cần/đã nhúng font Unicode tùy chỉnh dưới dạng mã hóa Base64 thông qua phương thức `doc.addFileToVFS()` và `doc.addFont()`.
3. **Chuẩn hóa chuỗi (Normalize)**: Có, tiếng Việt nên được chuẩn hóa sang dạng **NFC** (`text.normalize('NFC')`) để đảm bảo các dấu tiếng Việt đi liền với ký tự gốc, tránh việc jsPDF hiển thị tách rời dấu (lỗi do dạng NFD).

### E. Quyền & cơ chế is_system

1. **Chặn sửa/xóa is_system**: Hiện tại, cơ chế chặn sửa/xóa các mẫu tem hệ thống (`is_system = true`) mới chỉ được thiết lập trên tầng giao diện (UI) bằng cách ẩn nút xóa và nút cập nhật trực tiếp. Ở tầng cơ sở dữ liệu, bảng `printing_templates` cho phép người dùng tùy ý thêm và sửa xóa (RLS policy cho phép `anon` và `authenticated` thực hiện thao tác thông qua chính sách chung).
2. **Override**: Chưa có vai trò/quyền riêng biệt nào (như Admin) được định nghĩa trên UI để ghi đè hoặc chỉnh sửa mẫu hệ thống `is_system = true`.
