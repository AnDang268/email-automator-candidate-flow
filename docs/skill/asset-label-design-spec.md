# Tài liệu thiết kế tính năng: Dán nhãn tài sản (Asset Label)

**Phiên bản:** 1.0  
**Ngày:** 19/04/2025  
**Trạng thái:** Draft — chuyển cho team phát triển  

---

## 1. Tổng quan tính năng

Tính năng **Dán nhãn tài sản** cho phép người dùng thiết kế, tùy chỉnh và in tem nhãn cho tài sản thiết bị trong hệ thống quản lý tài sản. Người dùng có thể tùy chỉnh khổ giấy, nội dung, màu sắc, font chữ và xuất file PDF để gửi xưởng in decal.

### Mục tiêu

- Chuẩn hóa việc định danh tài sản vật lý bằng tem nhãn có QR code / barcode
- Tích hợp liền mạch với module quản lý tài sản hiện có
- Cho phép người dùng tự thiết kế và in tem mà không cần phần mềm đồ họa

---

## 2. Thông số kỹ thuật tem nhãn

### 2.1 Khổ giấy hỗ trợ

| Tên khổ | Kích thước (mm) | Dùng cho |
|---------|----------------|----------|
| Nhỏ | 30 × 20 | Thiết bị nhỏ: chuột, bàn phím, điện thoại |
| Trung bình | 50 × 30 | Máy in, màn hình |
| **Tiêu chuẩn (mặc định)** | **50 × 50** | Laptop, thiết bị IT văn phòng |
| Lớn | 70 × 40 | Máy móc, tủ rack |
| Tùy chỉnh | Nhập tay | Bất kỳ thiết bị nào |

> Khổ mặc định khi tạo mới: **50 × 50 mm**

### 2.2 Chất liệu tem gợi ý (ghi chú cho người dùng khi in)

- **Decal nhựa PET / PP** — bền, chống nước, chịu nhiệt, khuyến nghị cho thiết bị IT
- **Decal bạc (silver PET)** — chống giả mạo, bóc ra vỡ vụn
- **Decal giấy thường** — chi phí thấp, dùng nội thất/văn phòng khô ráo

---

## 3. Cấu trúc mã tài sản

### 3.1 Định dạng chuẩn

```
[Loại tài sản] - [Năm] - [Số thứ tự]
Ví dụ: IT-2025-0042
```

### 3.2 Định dạng mở rộng (nhiều chi nhánh)

```
[Chi nhánh] - [Phòng ban] - [Loại] - [STT]
Ví dụ: HCM-KT-IT-0042
```

### 3.3 Danh mục mã loại tài sản

| Nhóm tài sản | Mã | Ví dụ |
|---|---|---|
| Thiết bị IT | IT | IT-2025-0042 |
| Nội thất / văn phòng phẩm | VPP | VPP-2025-0010 |
| Máy móc thiết bị | MMT | MMT-2025-0003 |
| Phương tiện vận tải | PT | PT-2025-0001 |
| Thiết bị mạng | NET | NET-2025-0015 |
| Điện lạnh / điện tử | DT | DT-2025-0008 |

### 3.4 Quy tắc đặt mã

- Chỉ dùng chữ in hoa, số và dấu `-`
- Số thứ tự 4–6 chữ số, thêm số 0 ở đầu (ví dụ `0042` thay vì `42`)
- Không đổi mã sau khi đã dán — chỉ cập nhật trong hệ thống nếu chuyển phòng ban
- Năm dùng 4 chữ số (`2025`)

---

## 4. Thiết kế mẫu tem — Layout A (mẫu được chọn)

### 4.1 Mô tả bố cục

Layout A là mẫu được chọn làm chuẩn. Bố cục chia làm 3 vùng chính:

```
┌─────────────────────────────────────────────┐
│  [LOGO]   TÊN CÔNG TY / TỔ CHỨC            │  ← Header (màu chủ đạo)
├──────────────┬──────────────────────────────┤
│              │  Tên tài sản: ...            │
│  [QR CODE]   │  Mã tài sản:  IT-2025-0042  │  ← Thân tem
│   (lớn)      │  Phòng ban:   Kỹ thuật      │
│              │  Phụ trách:   Nguyễn Văn A  │
├──────────────┴──────────────────────────────┤
│  Serial: ...   Ngày SD: ...   Vị trí: ...  │  ← Thông tin phụ
├─────────────────────────────────────────────┤
│  [BARCODE]  IT-2025-0042 | SN:5CG1234XYZ   │  ← Footer barcode
└─────────────────────────────────────────────┘
```

### 4.2 Các vùng nội dung

| Vùng | Nội dung | Bắt buộc |
|------|----------|----------|
| Header | Logo công ty + Tên công ty | Có |
| QR Code | Liên kết động đến hồ sơ tài sản | Có |
| Tên tài sản | Tên đầy đủ của thiết bị | Có |
| Mã tài sản | Mã định danh duy nhất | Có |
| Phòng ban | Đơn vị sở hữu | Có |
| Người phụ trách | Tên người dùng | Tùy chọn |
| Serial Number | Số sê-ri nhà sản xuất | Tùy chọn |
| Ngày sử dụng | Ngày đưa vào dùng | Tùy chọn |
| Vị trí | Tầng / phòng đặt thiết bị | Tùy chọn |
| Bảo hành đến | Ngày hết bảo hành | Tùy chọn |
| Barcode | Mã vạch mã tài sản + serial | Tùy chọn |

---

## 5. Tính năng tùy chỉnh (Label Designer)

### 5.1 Tùy chỉnh khổ giấy

- Chọn từ danh sách khổ có sẵn hoặc nhập kích thước tùy chỉnh (mm)
- Preview cập nhật realtime theo tỷ lệ thực
- Hỗ trợ cả chiều dọc và chiều ngang

### 5.2 Tùy chỉnh nội dung

- Bật/tắt từng trường thông tin (checkbox)
- Nhập nội dung mẫu (template) với biến động: `{{asset_name}}`, `{{asset_code}}`, `{{department}}`, ...
- Hỗ trợ đa ngôn ngữ: Tiếng Việt / Tiếng Anh

### 5.3 Tùy chỉnh QR Code động

QR code phải là **động** — nội dung QR phụ thuộc cấu hình:

| Chế độ | Nội dung QR | Mô tả |
|--------|-------------|-------|
| URL hồ sơ (mặc định) | `https://app.domain.com/assets/{asset_id}` | Mở trực tiếp hồ sơ tài sản |
| Mã tài sản thuần | `IT-2025-0042` | Dùng cho scanner nội bộ |
| JSON metadata | `{"id":"IT-2025-0042","sn":"5CG..."}` | Tích hợp hệ thống bên ngoài |
| URL tùy chỉnh | Nhập tay | Linh hoạt |

**Lưu ý kỹ thuật:**
- Dùng thư viện `qrcode` (Node.js) hoặc `python-qrcode` để sinh QR
- Kích thước QR tối thiểu: 20 × 20 mm để đảm bảo scan được
- Error correction level: **M** (15%) — cân bằng giữa kích thước và độ bền
- Khi URL quá dài (>100 ký tự), rút gọn bằng short URL nội bộ

### 5.4 Tùy chỉnh màu sắc

- Màu header (nền header + text header)
- Màu accent (màu mã tài sản, border)
- Màu nền tem
- Bộ preset màu có sẵn: Xanh dương, Xanh lá, Tím, Đỏ cam, Xám đen, Cam vàng
- Color picker tự do (hex input)

### 5.5 Tùy chỉnh font chữ

| Thuộc tính | Tùy chọn |
|---|---|
| Font family | Arial, Roboto, Open Sans, Helvetica, Times New Roman |
| Cỡ chữ tên TS | 8–14pt |
| Cỡ chữ mã TS | 8–14pt (bold mặc định) |
| Cỡ chữ thông tin phụ | 6–10pt |
| In đậm / In nghiêng | Bật/tắt theo từng trường |

> **Lưu ý:** Font chữ phải được nhúng vào PDF khi xuất để đảm bảo hiển thị đúng trên máy in.

---

## 6. Chức năng xuất file

### 6.1 Xuất PDF để in

- Xuất file PDF đúng kích thước vật lý (mm), không scale
- **Layout tờ in:** Bố cục nhiều tem trên 1 trang A4

| Khổ tem | Số tem/tờ A4 | Bố cục |
|---------|-------------|--------|
| 50×50 mm | 16 tem | Lưới 4×4 |
| 50×30 mm | 24 tem | Lưới 4×6 |
| 70×40 mm | 10 tem | Lưới 2×5 |
| 30×20 mm | 40 tem | Lưới 5×8 |

- Margin tờ in: 10mm tất cả các cạnh
- Khoảng cách giữa các tem: 3mm
- Hỗ trợ xuất: 1 tem đơn lẻ, nhiều tem cùng loại, hoặc batch nhiều tài sản khác nhau

### 6.2 Thông số PDF

```
- DPI: 300 (chất lượng in)
- Color space: CMYK (nếu xưởng in yêu cầu) hoặc RGB
- Font: Embedded
- Bleed: 2mm (tùy chọn, cho in chuyên nghiệp)
- Định dạng: PDF/X-1a hoặc PDF thường
```

### 6.3 Xuất PNG / SVG

- PNG: 300 DPI, nền trắng
- SVG: vector, scale tự do

---

## 7. Luồng người dùng (User Flow)

```
Danh sách tài sản
       │
       ▼
Chọn tài sản cần in tem
       │
       ▼
Chọn mẫu tem (Layout A / B / C)
       │
       ▼
Label Designer
  ├── Chọn khổ giấy
  ├── Bật/tắt trường thông tin
  ├── Tùy chỉnh màu sắc
  ├── Tùy chỉnh font chữ
  ├── Cấu hình QR code
  └── Preview realtime
       │
       ▼
Xuất PDF / PNG / SVG
       │
       ▼
In từ trình duyệt hoặc gửi xưởng in
```

---

## 8. Yêu cầu kỹ thuật

### 8.1 Frontend

- **Preview realtime:** Dùng `<canvas>` HTML5 hoặc SVG, cập nhật ngay khi người dùng thay đổi bất kỳ trường nào
- **Tỷ lệ hiển thị:** 1mm = ~3.78px tại 96dpi màn hình; canvas preview nên scale để vừa khung hiển thị
- **Thư viện QR:** `qrcode.js` (client-side) để preview; backend sinh QR cho PDF
- **Thư viện PDF:** `jsPDF` (client-side đơn giản) hoặc render server-side bằng `puppeteer` / `WeasyPrint` để đảm bảo chất lượng in

### 8.2 Backend (nếu render server-side)

```
POST /api/labels/preview
Body: { template_id, asset_ids[], config: { size, colors, fonts, fields, qr_mode } }
Response: PNG blob (preview)

POST /api/labels/export-pdf
Body: { template_id, asset_ids[], config, layout: { per_page, margin, gap } }
Response: PDF file download
```

### 8.3 Lưu trữ template

```json
{
  "template_id": "uuid",
  "name": "Tem IT tiêu chuẩn",
  "layout": "A",
  "size": { "width": 50, "height": 50, "unit": "mm" },
  "colors": {
    "primary": "#185FA5",
    "accent": "#E6F1FB",
    "text_accent": "#185FA5"
  },
  "fonts": {
    "family": "Arial",
    "size_name": 10,
    "size_code": 11,
    "size_meta": 8
  },
  "fields": {
    "company_name": true,
    "asset_name": true,
    "asset_code": true,
    "department": true,
    "owner": true,
    "serial": true,
    "date": true,
    "location": true,
    "warranty": false,
    "barcode": true
  },
  "qr": {
    "mode": "url",
    "url_pattern": "https://app.domain.com/assets/{{asset_id}}",
    "error_correction": "M"
  },
  "created_at": "2025-04-19T00:00:00Z",
  "updated_at": "2025-04-19T00:00:00Z"
}
```

### 8.4 Biến template động

Các biến được thay thế khi render:

| Biến | Dữ liệu nguồn |
|------|--------------|
| `{{asset_id}}` | ID nội bộ hệ thống |
| `{{asset_code}}` | Mã tài sản (VD: IT-2025-0042) |
| `{{asset_name}}` | Tên tài sản |
| `{{department}}` | Tên phòng ban |
| `{{owner}}` | Tên người phụ trách |
| `{{serial}}` | Serial number |
| `{{purchase_date}}` | Ngày mua |
| `{{use_date}}` | Ngày đưa vào sử dụng |
| `{{location}}` | Vị trí đặt |
| `{{warranty_date}}` | Ngày hết bảo hành |
| `{{company_name}}` | Tên công ty (từ cấu hình hệ thống) |

---

## 9. Giao diện người dùng — Màn hình chính

### 9.1 Label Designer Screen

```
┌─────────────────────────────────────────────────────────────────┐
│  Thiết kế tem nhãn                                    [Lưu mẫu] │
├──────────────────────────────┬──────────────────────────────────┤
│  PANEL TRÁI: Tùy chỉnh       │  PANEL PHẢI: Preview             │
│                              │                                   │
│  [Tab: Nội dung]             │   ┌─────────────────────┐         │
│  ─────────────────────────   │   │   Preview tem        │         │
│  Tên công ty: [________]     │   │   (tỷ lệ 1:1)        │         │
│  Tên tài sản: [________]     │   │                     │         │
│  Mã tài sản:  [________]     │   └─────────────────────┘         │
│  Phòng ban:   [________]     │                                   │
│  Phụ trách:   [________]     │  Kích thước: 50 × 50 mm           │
│  Serial:      [________]     │                                   │
│  Ngày SD:     [________]     │  ─────────────────────────────    │
│  Vị trí:      [________]     │  Gợi ý in ấn:                    │
│  BH đến:      [________]     │  Chất liệu: Decal PET             │
│                              │  Máy in: Laser / Offset           │
│  [Tab: Màu sắc]              │  16 tem / tờ A4                   │
│  ─────────────────────────   │                                   │
│  Màu chủ đạo: [🎨] [Preset]  │                                   │
│  Màu accent:  [🎨]           │                                   │
│  Màu text:    [🎨]           │                                   │
│                              │                                   │
│  [Tab: Font chữ]             │                                   │
│  ─────────────────────────   │                                   │
│  Font: [Arial      ▼]        │                                   │
│  Cỡ tên TS: [10pt  ▼]        │                                   │
│  Cỡ mã TS:  [11pt  ▼]        │                                   │
│                              │                                   │
│  [Tab: QR Code]              │                                   │
│  ─────────────────────────   │                                   │
│  Chế độ: [URL hồ sơ  ▼]      │                                   │
│  URL: [https://...]          │                                   │
│                              │                                   │
│  [Tab: Khổ giấy]             │                                   │
│  ─────────────────────────   │                                   │
│  Khổ: [50×50mm  ▼]           │                                   │
│  Rộng: [50] Cao: [50] mm     │                                   │
│                              │                                   │
├──────────────────────────────┴──────────────────────────────────┤
│  [Xuất PDF]  [Xuất PNG]  [Xuất SVG]                  [Hủy]      │
└─────────────────────────────────────────────────────────────────┘
```

### 9.2 Màn hình xuất PDF — Chọn bố cục tờ in

```
┌────────────────────────────────────────────┐
│  Xuất PDF để in                            │
├────────────────────────────────────────────┤
│  Khổ tờ in:    [A4 ▼]                      │
│  Số tem/tờ:    16 (tự động tính)           │
│  Bố cục:       4 × 4                       │
│  Margin:       [10] mm                     │
│  Khoảng cách:  [3] mm                      │
│                                            │
│  Tài sản in:   ● Tài sản đang chọn (1)    │
│                ○ Nhiều tài sản (chọn list)  │
│                ○ In nhiều bản: [___] bản   │
│                                            │
│  [Xem trước tờ in]    [Xuất PDF]           │
└────────────────────────────────────────────┘
```

---

## 10. Phân quyền

| Hành động | Admin | Quản lý TS | Nhân viên |
|-----------|-------|-----------|----------|
| Tạo / chỉnh sửa template | ✓ | ✓ | ✗ |
| Xuất PDF (tài sản mình phụ trách) | ✓ | ✓ | ✓ |
| Xuất PDF (tất cả tài sản) | ✓ | ✓ | ✗ |
| Xem danh sách template | ✓ | ✓ | ✓ |
| Xóa template | ✓ | ✗ | ✗ |

---

## 11. Checklist phát triển

### Backend
- [ ] API `GET /api/label-templates` — danh sách template
- [ ] API `POST /api/label-templates` — tạo template mới
- [ ] API `PUT /api/label-templates/:id` — cập nhật template
- [ ] API `DELETE /api/label-templates/:id` — xóa template
- [ ] API `POST /api/labels/preview` — sinh ảnh preview
- [ ] API `POST /api/labels/export-pdf` — xuất PDF
- [ ] Sinh QR code động theo `asset_id` và `qr_mode`
- [ ] Nhúng font vào PDF khi xuất
- [ ] Hỗ trợ batch export nhiều tài sản

### Frontend
- [ ] Màn hình Label Designer với 5 tab tùy chỉnh
- [ ] Canvas preview realtime (cập nhật < 200ms)
- [ ] Bộ color picker + preset màu
- [ ] Dropdown font family + cỡ chữ
- [ ] Selector khổ giấy + nhập tùy chỉnh
- [ ] Toggle bật/tắt từng trường
- [ ] Cấu hình QR mode
- [ ] Màn hình xuất PDF với tùy chọn bố cục tờ in
- [ ] Lưu / tải template

### QA / Kiểm thử
- [ ] In thử trên máy in laser với decal PET 50×50mm
- [ ] Kiểm tra scan QR bằng camera điện thoại (iOS / Android)
- [ ] Kiểm tra scan barcode bằng máy scan cầm tay
- [ ] Kiểm tra PDF đúng kích thước vật lý (không bị scale khi in)
- [ ] Kiểm tra font nhúng đúng (không bị fallback font)
- [ ] Test batch export 100+ tài sản cùng lúc

---

## 12. Thư viện & công nghệ gợi ý

| Chức năng | Thư viện gợi ý |
|-----------|----------------|
| Sinh QR Code | `qrcode` (npm) / `python-qrcode` |
| Sinh Barcode | `jsbarcode` (npm) / `python-barcode` |
| Render PDF client | `jsPDF` + `html2canvas` |
| Render PDF server | `puppeteer` (headless Chrome) hoặc `WeasyPrint` |
| Canvas preview | HTML5 Canvas API (native) |
| Color picker | `react-colorful` hoặc native `<input type="color">` |
| Font embedding | `PDFKit` (Node.js) hỗ trợ tốt nhất |

---

*Tài liệu này được tổng hợp từ buổi trao đổi thiết kế ngày 19/04/2025.*  
*Mọi thay đổi cần cập nhật phiên bản và ghi chú changelog.*
