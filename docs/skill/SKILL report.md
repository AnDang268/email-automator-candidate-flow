---
name: report-print-design
description: >
  Thiết kế report (báo cáo) và mẫu in (print template) cho ứng dụng web quản lý.
  Dùng skill này bất cứ khi nào người dùng nhắc đến: "thiết kế report", "mẫu in",
  "print view", "xuất bản in", "tạo báo cáo", "layout report", "bố cục in",
  "template in", "xuất PDF", "xuất Excel từ màn hình", "in danh sách", "in phiếu",
  hoặc muốn biến một màn hình dữ liệu thành tài liệu có thể in/tải xuống.
  Skill này dùng chung cho cả 2 vai trò: (1) Designer/Dev thiết kế mẫu in mới từ
  đầu, (2) Dev tích hợp print view vào màn hình có sẵn.
  LUÔN dùng skill này khi có yêu cầu liên quan đến in ấn, export PDF/Excel từ UI.
---

# Report & Print Design Skill

## Quy trình làm việc (3 bước)

```
Bước 1: PHÂN TÍCH        Bước 2: THIẾT KẾ         Bước 3: XUẤT CODE
─────────────────        ────────────────          ──────────────────
Loại report?         →   Layout + spec        →    HTML/CSS/React
Dữ liệu đầu vào?         Zones diagram             @media print
Khổ giấy?                Typography spec           Export hook
Edge cases?               Color tokens              Checklist QA
```

→ Đọc `references/layout-zones.md` để xem sơ đồ chi tiết từng loại layout.
→ Đọc `references/spec-tokens.md` để xem bảng spec màu, font, spacing.
→ Xem `references/edge-cases.md` để xử lý data rỗng, số âm, tên dài.

---

## Bước 1 — Phân tích yêu cầu

Trước khi thiết kế, xác định 5 thông tin này:

| # | Câu hỏi | Ảnh hưởng đến |
|---|---------|--------------|
| 1 | Loại report? (so sánh / danh sách / phiếu / tổng hợp) | Layout template |
| 2 | Khổ giấy? (A4 đứng / A4 ngang / A5) | `@page` size |
| 3 | Dữ liệu đầu vào trông như thế nào? | Cấu trúc `data` prop |
| 4 | Ai đọc report này? (BOD / kế toán / kho) | Mức độ chi tiết |
| 5 | Cần xuất gì? (in giấy / PDF / Excel / cả 3) | Export method |

Nếu user cung cấp screenshot màn hình → đọc trực tiếp từ ảnh, không cần hỏi thêm.

---

## Bước 2 — Thiết kế Layout

Mọi report đều gồm **5 zones** cố định:

```
┌─────────────────────────────────────────────────────┐  ← Zone A: DOC HEADER
│ [Logo/Tên CT]    [Tên báo cáo]    [Ngày/Người xuất] │    Cao: 60-80px khi in
│ [Đơn vị]         [Kỳ báo cáo]    [Trạng thái]       │
├─────────────────────────────────────────────────────┤
│ [Tổng 1]    [Tổng 2]    [Tổng 3]    [Tổng 4]        │  ← Zone B: SUMMARY BAR
│ metric card  metric card  metric card  metric card   │    Cao: 56-64px
├─────────────────────────────────────────────────────┤
│                                                     │
│              NỘI DUNG CHÍNH                         │  ← Zone C: CONTENT
│         (bảng / 2 cột / danh sách)                  │    Chiếm phần lớn trang
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Tổng cộng dòng cuối / Ký tên / Ghi chú]            │  ← Zone D: FOOTER TABLE
├─────────────────────────────────────────────────────┤
│ Hệ thống: ...    Dữ liệu: Realtime    Trang: 1/N    │  ← Zone E: PAGE FOOTER
└─────────────────────────────────────────────────────┘
```

---

## Bước 3 — Template code chuẩn

### 3.1 Skeleton HTML/React

```jsx
// ReportTemplate.jsx — skeleton dùng chung mọi loại report
export default function ReportTemplate({ meta, summary, content, footer }) {
  return (
    <div className="report-root">
      {/* Toolbar — chỉ hiện trên screen, ẩn khi in */}
      <PrintToolbar meta={meta} />

      {/* Vùng in */}
      <div className="print-area">
        <ZoneA meta={meta} />          {/* Header tài liệu */}
        <ZoneB summary={summary} />    {/* Summary cards */}
        <ZoneC content={content} />    {/* Nội dung chính */}
        <ZoneD footer={footer} />      {/* Footer bảng */}
        <ZoneE meta={meta} />          {/* Footer trang */}
      </div>
    </div>
  );
}
```

### 3.2 CSS bắt buộc

```css
/* --- @page: đặt khổ giấy và margin --- */
@media print {
  @page {
    size: A4 landscape;   /* A4 portrait | A4 landscape | A5 portrait */
    margin: 12mm 15mm;    /* top/bottom | left/right */
  }

  /* Ẩn tất cả thứ không in */
  .no-print, nav, .sidebar, .toolbar, button, .breadcrumb {
    display: none !important;
  }

  /* Màu nền in ra đúng — QUAN TRỌNG */
  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }

  body { font-family: Arial, sans-serif; font-size: 10pt; color: #000; }

  /* Không cắt ngang block quan trọng */
  .group-block, .summary-bar, .zone-a { break-inside: avoid; }

  /* Zone A luôn đầu trang */
  .zone-a { page-break-after: avoid; }
}
```

### 3.3 Data prop chuẩn

```typescript
// Cấu trúc data đầu vào chuẩn — dùng cho mọi loại report
interface ReportData {
  meta: {
    title: string;          // "Báo cáo Ngân sách IT 2026"
    subtitle?: string;      // "Phân tích Dự toán vs Thực chi"
    unit: string;           // "KTT · Tlexvn"
    period: string;         // "Năm đơn 2026"
    printedBy?: string;     // "Admin"
    status?: string;        // "Realtime" | "Cached" | "Draft"
    filename: string;       // dùng cho export: "NganSach_IT_2026"
  };

  summary: Array<{
    label: string;          // "Tổng dự toán"
    value: number;          // 683605598
    format: 'currency' | 'number' | 'percent';
    variant?: 'positive' | 'negative' | 'neutral';  // màu hiển thị
  }>;

  groups: Array<{
    id: string;
    name: string;           // "Chi phí phần mềm"
    budgetTotal?: number;
    actualTotal?: number;
    items: Array<{
      id: string;
      name: string;
      date?: string;
      budgetAmount?: number;
      actualAmount?: number;
      note?: string;
    }>;
  }>;

  diffSummary?: {           // Zone D: dòng đối chiếu cuối
    budget: number;
    actual: number;
    diff: number;           // budget - actual
    usageRate: number;      // actual / budget
  };
}
```

### 3.4 Export methods

**Cách A — In giấy / PDF qua browser:**
```js
function handlePrint() {
  window.print(); // Browser tự hiện dialog chọn máy in / Save as PDF
}
```

**Cách B — Export CSV/Excel (không cần thư viện):**
```js
function exportCSV(data, filename) {
  const bom = '\uFEFF'; // BOM cho tiếng Việt đọc đúng trong Excel
  const rows = buildRows(data); // mảng 2D
  const csv = rows.map(r =>
    r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: `${filename}_${new Date().toISOString().slice(0,10)}.csv`
  });
  a.click();
}
```

**Cách C — Export Excel có format (dùng SheetJS):**
```js
import * as XLSX from 'xlsx'; // npm install xlsx

function exportXLSX(data) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(buildRows(data));
  ws['!cols'] = [{ wch: 45 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Báo cáo');
  XLSX.writeFile(wb, `${data.meta.filename}.xlsx`);
}
```

---

## Bảng chọn nhanh theo loại report

| Loại | Khổ giấy | Zone C layout | Export |
|------|----------|--------------|--------|
| So sánh 2 nguồn dữ liệu | A4 ngang | `grid: 1fr 1fr` | Print + CSV |
| Danh sách giao dịch | A4 đứng | `table` full width | Print + Excel |
| Phiếu chi / phiếu thu | A5 đứng | Single column + chữ ký | Print only |
| Báo cáo tổng hợp tháng/quý | A4 đứng | Mixed (chart + table) | Print + PDF |
| Bảng lương | A3 ngang | Wide table | Excel |
| BOD report | A4 đứng | Sections có heading | PDF |

→ Xem ví dụ HTML đầy đủ từng loại trong `references/layout-zones.md`

---

## QA Checklist — trước khi bàn giao

### Screen
- [ ] Toolbar hiển thị đúng 2 nút: "Xuất bản in" và "Tải Excel"
- [ ] Dữ liệu render đúng, số tiền format đúng locale `vi-VN`
- [ ] Responsive trên 1280px+

### Print Preview (Ctrl+P trong Chrome)
- [ ] Toolbar/nav/sidebar biến mất
- [ ] Khổ giấy đúng (A4/A5/landscape)
- [ ] Màu nền header in ra (không trắng xóa)
- [ ] Không có block bị cắt giữa trang
- [ ] Font in ra đọc được (min 9pt)
- [ ] Zone E (page footer) hiện số trang

### Export
- [ ] CSV mở trong Excel không bị lỗi font tiếng Việt
- [ ] Công thức SUM/% trong Excel tự tính khi thay số
- [ ] Filename có ngày tháng năm

### Edge cases
- [ ] Nhóm không có item → ẩn nhóm (không hiện row rỗng)
- [ ] Số tiền = 0 → hiển thị `-` không phải `0`
- [ ] Tên hạng mục > 60 ký tự → wrap, không overflow ngang
- [ ] `actual = undefined` → hiển thị `—` (chưa có dữ liệu)

---

## Màu sắc chuẩn hệ thống

```css
/* Dùng nhất quán trong toàn bộ report */
--rpt-brand:        #c8102e;   /* Đỏ thương hiệu — nút in, border header */
--rpt-budget-bg:    #0d3d2e;   /* Nền header cột Dự toán */
--rpt-actual-bg:    #1e1e1e;   /* Nền header cột Thực tế */
--rpt-positive:     #1a7a4a;   /* Số dương, còn dư, badge OK */
--rpt-negative:     #c8102e;   /* Số âm, vượt ngân sách */
--rpt-neutral:      #374151;   /* Text thông thường khi in */
--rpt-muted:        #6b7280;   /* Label, metadata */
--rpt-border:       #e5e7eb;   /* Đường kẻ bảng */
--rpt-surface:      #f9fafb;   /* Nền nhóm header, summary bar */
```
