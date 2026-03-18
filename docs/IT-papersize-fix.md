# Fix Khổ Giấy — IT.html (MỤC TIÊU IT 2026)
> File: `IT.html`  
> Ngày phân tích: 18/3/2026  
> Phương án: **A3 Landscape + thu hẹp cột C & N**

---

## Vấn đề

Bảng hiện tại rộng **1987px = 525mm**, vượt quá mọi khổ giấy thông dụng khi in/export PDF:

| Khổ giấy | Kích thước | Kết quả |
|---|---|---|
| A4 Landscape | 297 × 210mm | ❌ Chỉ đủ 52% |
| A3 Landscape | 420 × 297mm | ❌ Chỉ đủ 74% |
| A2 Landscape | 594 × 420mm | ✅ Vừa đủ nhưng ít máy in hỗ trợ |

---

## Nguyên nhân

2 cột chiếm width lớn không cần thiết:

| Cột | Vai trò | Width hiện tại | Width đề xuất | Tiết kiệm |
|---|---|---|---|---|
| **C** | KPI (Key Performance Indicator) | 311px (82mm) | 200px (53mm) | −111px |
| **N** | Ghi chú | 288px (76mm) | 190px (50mm) | −98px |

**Tổng tiết kiệm: −209px (~55mm)**  
Width mới: 1778px = **470mm** → vừa A3 với margin 20mm mỗi bên.

---

## Cách fix

### Bước 1 — Sửa width 2 cột trong HTML

Tìm trong `<thead>` và sửa:

```html
<!-- TRƯỚC -->
<th id="818024391C2" style="width:311px;" class="column-headers-background">C</th>
<th id="818024391C13" style="width:288px;" class="column-headers-background">N</th>

<!-- SAU -->
<th id="818024391C2" style="width:200px;" class="column-headers-background">C</th>
<th id="818024391C13" style="width:190px;" class="column-headers-background">N</th>
```

---

### Bước 2 — Thêm CSS `@page` vào `<style>` trong file HTML

```css
@media print {
  @page {
    size: A3 landscape;
    margin: 15mm 20mm 15mm 20mm; /* top right bottom left */
  }

  /* Ẩn row/col header thừa của Google Sheets export */
  .row-headers-background,
  .column-headers-background,
  .freezebar-origin-ltr {
    display: none !important;
  }

  /* Giữ layout bảng */
  .waffle {
    table-layout: fixed;
    width: 100%;
    page-break-inside: avoid;
  }

  /* Tránh ngắt trang giữa dòng */
  tr {
    page-break-inside: avoid;
  }
}
```

---

### Bước 3 — Export PDF bằng Puppeteer

```js
const puppeteer = require('puppeteer');

const browser = await puppeteer.launch();
const page = await browser.newPage();

await page.goto('file:///path/to/IT.html', { waitUntil: 'networkidle0' });

await page.pdf({
  landscape: true,
  format: 'A3',
  printBackground: true,
  margin: {
    top:    '15mm',
    right:  '20mm',
    bottom: '15mm',
    left:   '20mm',
  },
  displayHeaderFooter: false,
});

await browser.close();
```

---

## Kết quả sau fix

| | Trước | Sau |
|---|---|---|
| Khổ giấy | Không xác định | **A3 Landscape** |
| Width bảng | 1987px (525mm) | 1778px (470mm) |
| Margin | — | 15mm top/bottom, 20mm left/right |
| Vừa trang | ❌ | ✅ |
| Máy in hỗ trợ | A2 trở lên | **A3 — văn phòng thông thường** |

---

## Lưu ý

- Cột C (KPI) và N (Ghi chú) có nội dung dài → cần bật `word-wrap: break-word` và `white-space: normal` (đã có sẵn trong class `.s2`, `.s9`, `.s13`, `.s16`).
- Nếu nội dung cột C hoặc N bị tràn sau khi thu hẹp, tăng `height` của row tương ứng hoặc giảm `font-size` xuống `10pt` riêng cho 2 cột đó.
- Không thu hẹp thêm các cột khác — các cột còn lại đã ở mức tối thiểu hợp lý.
