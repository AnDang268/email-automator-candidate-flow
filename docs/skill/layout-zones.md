# Layout Zones — Chi tiết từng loại report

## Cách đọc sơ đồ

```
[label]      = zone / vùng nội dung
─────        = border / đường kẻ
số px/mm     = kích thước gợi ý khi in (10pt base)
*            = bắt buộc có
(opt)        = tuỳ chọn
```

---

## Layout 1 — So sánh 2 cột (Dự toán vs Thực chi)
**Dùng cho:** Ngân sách, Kế hoạch vs Thực hiện, Dự báo vs Thực tế  
**Khổ giấy:** A4 ngang (297×210mm)

```
┌──────────────────────────────────────────────────────────────────────┐
│ * ZONE A — DOC HEADER                                    cao: 20mm   │
│                                                                      │
│  [Tên CT / Logo]     [Tên báo cáo — to, bold]     [Ngày in]         │
│  [Đơn vị]            [Kỳ báo cáo / Mô tả]         [Người xuất]      │
│                                                    [Trạng thái]      │
├──────────────────────────────────────────────────────────────────────┤
│ * ZONE B — SUMMARY BAR                               cao: 16mm       │
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐   │
│  │ Tổng dự toán │  │  Đã thực chi │  │ Còn lại / % sử dụng      │   │
│  │  683.605.598 │  │  146.770.173 │  │  536.835.425  (21,5%)    │   │
│  └──────────────┘  └──────────────┘  └──────────────────────────┘   │
├─────────────────────────────┬────────────────────────────────────────┤
│ * ZONE C — CỘT TRÁI         │ * ZONE C — CỘT PHẢI                   │
│   [Header nền #0d3d2e]      │   [Header nền #1e1e1e]                 │
│   CẤU TRÚC DỰ TOÁN  badge  │   GIAO DỊCH THỰC TẾ  badge            │
│   ─────────────────────────│───────────────────────────────────────  │
│   [Nhóm hạng mục]   tổng   │   [Nhóm giao dịch]   tổng             │
│     - Item A     số tiền   │     - Giao dịch 1    -số tiền          │
│     - Item B     số tiền   │       ngày / note                      │
│     - Item C     số tiền   │     - Giao dịch 2    -số tiền          │
│   [Nhóm 2]          tổng   │   [Nhóm 2]            tổng            │
│     - ...                  │     - ...                              │
├─────────────────────────────┴────────────────────────────────────────┤
│ * ZONE D — DIFF FOOTER                               cao: 14mm       │
│                                                                      │
│   Tổng dự toán: 683.605.598    Đã chi: 146.770.173    Chênh: +536M  │
├──────────────────────────────────────────────────────────────────────┤
│ (opt) ZONE E — PAGE FOOTER                           cao: 6mm        │
│  Hệ thống: KTT · Tlexvn       Dữ liệu: Realtime       Trang: 1/1   │
└──────────────────────────────────────────────────────────────────────┘

CSS Zone C:
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;               ← tạo đường kẻ giữa 2 cột
  background: #e5e7eb;    ← màu gap = màu border
```

---

## Layout 2 — Danh sách giao dịch (1 cột)
**Dùng cho:** Lịch sử giao dịch, Danh sách đơn hàng, Nhật ký hoạt động  
**Khổ giấy:** A4 đứng (210×297mm)

```
┌──────────────────────────────────────────┐
│ * ZONE A — DOC HEADER          cao: 18mm │
│  [Logo]  [Tên báo cáo]  [Ngày/Người]     │
│          [Kỳ / Bộ lọc đang áp dụng]     │
├──────────────────────────────────────────┤
│ * ZONE B — SUMMARY BAR         cao: 14mm │
│  [Tổng giao dịch] [Tổng tiền] [Từ→Đến]  │
├──────────────────────────────────────────┤
│ * ZONE C — TABLE                         │
│                                          │
│  STT │ Ngày  │ Mô tả          │ Số tiền  │
│  ────┼───────┼────────────────┼────────  │
│   1  │ 1/1   │ Mua máy tính   │ -6.000K  │
│   2  │ 3/3   │ GG Workspace   │ -29.229K │
│  ... │  ...  │ ...            │  ...     │
│                                          │
│  Mỗi row: height 20px khi in             │
│  Font: 9pt (để vừa nhiều dòng trên 1 trang)
│  table-layout: fixed — tránh overflow    │
├──────────────────────────────────────────┤
│ * ZONE D — TOTAL ROW           cao: 10mm │
│  TỔNG CỘNG:              XX giao dịch   │
│                           XXX.XXX.XXX ₫  │
├──────────────────────────────────────────┤
│ (opt) ZONE E               cao: 6mm     │
│  Hệ thống: ...         Trang: 1/N       │
└──────────────────────────────────────────┘

CSS Zone C:
  table { width: 100%; table-layout: fixed; border-collapse: collapse; }
  th    { background: #1e1e1e; color: #fff; padding: 6px 8px; font-size: 9pt; }
  td    { padding: 5px 8px; border-bottom: 0.5px solid #e5e7eb; font-size: 9pt; }
  tr:nth-child(even) td { background: #f9fafb; }  /* zebra stripe */
```

---

## Layout 3 — Phiếu chi / Phiếu thu
**Dùng cho:** Phiếu chi tiền mặt, Phiếu thu, Hoá đơn nội bộ  
**Khổ giấy:** A5 đứng (148×210mm) — in 2 tờ / trang A4

```
┌─────────────────────────────────┐
│ * ZONE A                        │
│  [Logo công ty — lớn]           │
│  [Tên công ty / Địa chỉ]        │
│  ─────────────────────────────  │
│  PHIẾU CHI TIỀN MẶT             │  ← title lớn, bold
│  Số: PC-2026-001                │
│  Ngày: 10/03/2026               │
├─────────────────────────────────┤
│ * ZONE C — NỘI DUNG PHIẾU       │
│  Người nhận: ________________   │
│  Bộ phận:    ________________   │
│  Nội dung:   ________________   │
│              ________________   │
│  Số tiền:    6.000.000 đồng     │
│  Bằng chữ:   Sáu triệu đồng    │
│  Hạng mục:   Mua CCDC           │
├─────────────────────────────────┤
│ * ZONE D — KÝ TÊN               │
│                                 │
│  Người nhận    Kế toán    GĐ    │
│  (ký tên)     (ký tên)  (ký)   │
│  ___________  _________  ____  │
├─────────────────────────────────┤
│ (opt) ZONE E — 6mm              │
│  In ngày: 10/03/2026  Trang 1/1 │
└─────────────────────────────────┘

Trick in 2 phiếu / tờ A4:
  @page { size: A4 portrait; }
  .phieu { width: 148mm; display: inline-block; margin: 0 5mm; }
```

---

## Layout 4 — BOD Report / Tổng hợp tháng
**Dùng cho:** Báo cáo lãnh đạo, Tổng hợp tháng/quý  
**Khổ giấy:** A4 đứng

```
┌──────────────────────────────────────────┐
│ * ZONE A — COVER-STYLE HEADER            │
│  [Brand color bar top 8px]               │
│  [Logo]                                  │
│  BÁO CÁO NGÂN SÁCH IT                   │
│  Tháng 3 / 2026 · KTT                   │
│  [Brand color bar bottom 2px]            │
├──────────────────────────────────────────┤
│ * ZONE B — HIGHLIGHT METRICS  (2×2 grid) │
│  ┌───────────┐  ┌───────────┐            │
│  │ 683.6M ₫  │  │ 146.8M ₫  │            │
│  │ Dự toán   │  │ Thực chi  │            │
│  └───────────┘  └───────────┘            │
│  ┌───────────┐  ┌───────────┐            │
│  │   21,5%   │  │   78,5%   │            │
│  │ Đã dùng   │  │ Còn lại   │            │
│  └───────────┘  └───────────┘            │
├──────────────────────────────────────────┤
│ SECTION: Chi phí phần mềm               │  ← heading dạng section
│ ─────────────────────────────────────── │
│  [bảng breakdown phần mềm]               │
├──────────────────────────────────────────┤
│ SECTION: Mua sắm thiết bị               │
│  [bảng breakdown thiết bị]               │
├──────────────────────────────────────────┤
│ * ZONE D — NHẬN XÉT / GHI CHÚ           │
│  [Text area — người dùng điền]           │
├──────────────────────────────────────────┤
│ * ZONE D — KÝ TÊN DUYỆT                 │
│  Người lập    Kế toán trưởng    GĐ       │
└──────────────────────────────────────────┘
```

---

## Kích thước Typography khi in

| Vùng | Font size | Font weight | Ghi chú |
|------|-----------|-------------|---------|
| Tên báo cáo (Zone A title) | 14pt | bold | |
| Sub-title / kỳ báo cáo | 10pt | normal | color: #6b7280 |
| Summary value (Zone B) | 16pt | bold | |
| Summary label | 9pt | normal | |
| Group header | 9pt | bold | uppercase, letter-spacing 0.05em |
| Item row | 9pt | normal | |
| Số tiền | 9pt | 500 | text-align: right |
| Ngày / note | 8pt | normal | color: #9ca3af |
| Page footer | 8pt | normal | |
| Tổng cộng dòng | 10pt | bold | border-top 1.5pt |
