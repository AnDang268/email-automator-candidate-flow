# Edge Cases & Spec Tokens

## Edge Cases — Xử lý dữ liệu bất thường

| Tình huống | Hiển thị | Code |
|-----------|---------|------|
| Số tiền = 0 | `-` | `val === 0 ? '-' : fmt(val)` |
| Số tiền âm | `-6.000.000 ₫` đỏ | thêm class `negative` |
| `actual = null/undefined` | `—` (chưa có) | `val ?? '—'` |
| Nhóm không có item | Ẩn cả nhóm | `if (group.items.length === 0) return null` |
| Tên > 60 ký tự | Wrap 2 dòng, không cắt chữ | `word-break: break-word; white-space: normal` |
| Số rất lớn (> 1 tỷ) | `1.234.567.890 ₫` — không rút gọn khi in | dùng `toLocaleString('vi-VN')` |
| Không có dữ liệu | "Không có dữ liệu trong kỳ này" | empty state ở giữa Zone C |
| Cột phải ít item hơn cột trái | Cột phải có khoảng trắng ở dưới | `align-items: start` trên grid |
| % > 100 (vượt ngân sách) | `123,4%` màu đỏ + icon ⚠ | `variant: 'negative'` |
| Date format không nhất quán | Chuẩn hoá sang `DD/MM/YYYY` | `dayjs(val).format('DD/MM/YYYY')` |

## Format số tiền Việt Nam

```js
// Chuẩn — dùng cho mọi report
function formatVND(value) {
  if (value === null || value === undefined) return '—';
  if (value === 0) return '-';
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('vi-VN');
  return value < 0 ? `-${formatted} ₫` : `${formatted} ₫`;
}

// Ví dụ:
// formatVND(6000000)   → "6.000.000 ₫"
// formatVND(-29229173) → "-29.229.173 ₫"
// formatVND(0)         → "-"
// formatVND(null)      → "—"
```

## Format ngày tháng

```js
// Dùng nhất quán trong toàn report
const formatDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric'
}) : '—';
// → "10/03/2026"

const formatDateTime = (d) => d ? new Date(d).toLocaleString('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit'
}) : '—';
// → "10/03/2026, 14:30"
```

---

## Spec Tokens — Bảng màu & spacing

### Color tokens
```css
/* Brand */
--rpt-brand:        #c8102e;
--rpt-brand-dark:   #a00d25;

/* Column headers */
--rpt-budget-bg:    #0d3d2e;   /* Dự toán header */
--rpt-actual-bg:    #1e1e1e;   /* Thực tế header */

/* Amounts */
--rpt-positive:     #1a7a4a;   /* Còn dư, OK */
--rpt-negative:     #c8102e;   /* Vượt, âm */
--rpt-neutral:      #374151;   /* Số tiền bình thường */

/* UI chrome */
--rpt-surface:      #f9fafb;   /* Nền group header, zebra */
--rpt-border:       #e5e7eb;   /* Đường kẻ bảng */
--rpt-text:         #111827;   /* Text chính */
--rpt-muted:        #6b7280;   /* Label, phụ */
--rpt-hint:         #9ca3af;   /* Ngày, note nhỏ */
```

### Spacing (khi in — đơn vị mm)
```
Zone A height:      18-22mm
Zone B height:      14-16mm  
Zone D height:      12-14mm
Zone E height:      6mm
Row height (table): 7-8mm (tương đương 20px screen)
Group header:       8mm
Item indent:        8mm từ lề trái
Column gap:         1px (= border giữa 2 cột)
Page margin:        15mm trái/phải, 12mm trên/dưới
```

### Print font sizes
```
Title:          14pt bold
Section:        10pt bold  
Body:            9pt normal
Small/meta:      8pt normal
Total row:      10pt bold
```
