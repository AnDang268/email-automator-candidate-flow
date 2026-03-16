# Tích Hợp DocSign → Wiki — Tài Liệu Thiết Kế & UI

**Phiên bản**: 1.0  
**Ngày**: 16/03/2026  
**Áp dụng cho**: Hệ thống quản lý văn bản & thông báo nội bộ KTT  
**Đọc kèm**: Layout Guidelines v2.3 (Section 29, 30, 31)

---

## Mục Lục

1. [Tổng Quan Kiến Trúc](#1-tổng-quan-kiến-trúc)
2. [Luồng Nghiệp Vụ Đầy Đủ](#2-luồng-nghiệp-vụ-đầy-đủ)
3. [Document States](#3-document-states)
4. [Module DocSign — Soạn Thảo & Ký](#4-module-docsign--soạn-thảo--ký)
5. [Publish Gate — Cổng Phát Hành](#5-publish-gate--cổng-phát-hành)
6. [Wiki Page — Giao Diện Người Đọc](#6-wiki-page--giao-diện-người-đọc)
7. [Wiki Listing — Danh Sách Thông Báo](#7-wiki-listing--danh-sách-thông-báo)
8. [Download & Lưu Trữ](#8-download--lưu-trữ)
9. [Notification System](#9-notification-system)
10. [Data Model](#10-data-model)
11. [API Endpoints](#11-api-endpoints)
12. [Developer Checklist](#12-developer-checklist)

---

## 1. Tổng Quan Kiến Trúc

### 1.1 Nguyên Tắc Cốt Lõi

> Wiki **không lưu nội dung riêng**. Wiki chỉ là một **view layer** render lại từ Document record đã được ký duyệt trong DocSign.

```
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE (Single Source of Truth)        │
│                                                             │
│   documents table                                           │
│   ├── id, title, code, content_html                         │
│   ├── status: draft→pending→in_progress→completed          │
│   ├── signed_pdf_url                                        │
│   └── wiki_published: false → true                         │
│                                                             │
│                          ↕ (same record)                    │
│                                                             │
│   ┌──────────────────┐         ┌──────────────────────┐    │
│   │   DocSign Module  │         │    Wiki Module        │    │
│   │                  │         │                       │    │
│   │  Soạn thảo →     │ publish │  Render view          │    │
│   │  Ký online →     │ ──────► │  Download PDF         │    │
│   │  PDF có chữ ký   │         │  Notify nhân viên     │    │
│   └──────────────────┘         └──────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 Lợi Ích Tích Hợp

| Vấn đề cũ | Giải pháp tích hợp |
|-----------|-------------------|
| Ký xong phải copy paste lên wiki thủ công | 1 click "Publish to Wiki" sau khi ký xong |
| Nhân viên không biết văn bản nào chính thức | Badge "BOD đã ký" hiển thị rõ trên mọi bài |
| Download được bản chưa có chữ ký | Link luôn trỏ đến `_signed.pdf` |
| Phải tự forward email thông báo | Hệ thống tự gửi bulk email khi publish |
| Wiki có bài nháp, bài chính thức lẫn lộn | Chỉ tài liệu `status=completed` mới publish được |

---

## 2. Luồng Nghiệp Vụ Đầy Đủ

```
[Người tạo]                [Người ký]              [Hệ thống]           [Nhân viên]
     │                          │                        │                    │
     │ 1. Soạn thảo A4          │                        │                    │
     │    (compose/paste/upload)│                        │                    │
     │                          │                        │                    │
     │ 2. Cấu hình người ký     │                        │                    │
     │    + chọn thứ tự         │                        │                    │
     │                          │                        │                    │
     │ 3. Gửi link ký ─────────►│                        │                    │
     │                          │                        │                    │
     │                          │ 4. Mở link, xem A4     │                    │
     │                          │    Ký online            │                    │
     │                          │    (vẽ/gõ/upload)      │                    │
     │                          │                        │                    │
     │                          │ 5. Xác nhận ký ───────►│ Gắn sig vào PDF   │
     │                          │                        │ status=completed   │
     │◄────────────────────────────────────────────────── Notify hoàn tất     │
     │                          │                        │                    │
     │ 6. Publish to Wiki       │                        │                    │
     │    chọn scope + tags ───►│                        │                    │
     │                          │                        │ Tạo wiki page      │
     │                          │                        │ Gửi bulk email ───►│
     │                          │                        │                    │
     │                          │                        │         7. Xem     │
     │                          │                        │            Wiki    │
     │                          │                        │            ↓       │
     │                          │                        │         Download   │
     │                          │                        │         PDF signed │
```

---

## 3. Document States

### 3.1 State Machine

```
  DRAFT ──► PENDING ──► IN_PROGRESS ──► COMPLETED ──► [WIKI PUBLISHED]
    ▲                        │
    │                        ▼
    └──────────────────── REJECTED
                              
  Riêng: EXPIRED (quá hạn ký)
```

### 3.2 Bảng Trạng Thái & Badge

| Status | Label | Badge màu | Wiki publish? |
|--------|-------|-----------|---------------|
| `draft` | Bản nháp | Xám `#f3f4f6 / #6b7280` | ❌ Không |
| `pending` | Chờ ký | Vàng `#fef3c7 / #92400e` | ❌ Không |
| `in_progress` | Đang ký | Xanh dương `#eff6ff / #1e40af` | ❌ Không |
| `completed` | Hoàn tất | Xanh lá `#dcfce7 / #166534` | ✅ Cho phép |
| `rejected` | Bị từ chối | Đỏ `#fee2e2 / #991b1b` | ❌ Không |
| `expired` | Hết hạn | Xám mờ `#f3f4f6 / #9ca3af` | ❌ Không |

```css
/* Badge status styles */
.status-draft      { background: #f3f4f6; color: #6b7280; }
.status-pending    { background: #fef3c7; color: #92400e; }
.status-inprogress { background: #eff6ff; color: #1e40af; }
.status-completed  { background: #dcfce7; color: #166534; }
.status-rejected   { background: #fee2e2; color: #991b1b; }
.status-expired    { background: #f3f4f6; color: #9ca3af; }
```

---

## 4. Module DocSign — Soạn Thảo & Ký

### 4.1 Stepper 4 Bước

```
[1 Soạn thảo] → [2 Preview A4] → [3 Gửi trình ký] → [4 Hoàn tất & Publish]
```

### 4.2 Bước 1 — Soạn Thảo

#### 3 Nguồn Đầu Vào

```
Tab "Soạn thảo trực tiếp"   Tab "Paste từ Word"        Tab "Upload DOCX/PDF"
──────────────────────────   ─────────────────────       ──────────────────────
Rich text editor             Paste zone (Ctrl+V)         Drag & drop zone
Toolbar: B I U, List,        DOMPurify strip:            Mammoth.js (DOCX)
  Heading, Align             - xóa font/color inline     PDF.js (PDF)
  Undo/Redo                  - giữ B/I/U/list/heading    → parse → editor
```

#### Sidebar Thông Tin Tài Liệu

```
┌─────────────────────────┐
│ THÔNG TIN TÀI LIỆU      │
├─────────────────────────┤
│ Loại văn bản: [select]  │  Thông báo / Biên bản /
│                         │  Hợp đồng / Quyết định /
│                         │  KPI-BSC / Tự do
│ Số văn bản: [input]     │  VD: TB/02/2026/KTT
│ Tiêu đề: [input]        │  VD: THÔNG BÁO
│ V/v: [input]            │  Trích yếu
│ Kính gửi: [input]       │  Đối tượng nhận
├─────────────────────────┤
│ NGƯỜI KÝ                │
│ [Avatar] Tên người ký   │  Drag to reorder
│ + Thêm người ký         │
│ ☐ Ký tuần tự           │
├─────────────────────────┤
│ [Xem trước A4 →]        │
└─────────────────────────┘
```

### 4.3 Bước 2 — Preview A4

#### Layout A4 Chuẩn KTT

```
Trang A4 (210×297mm) — Lề: Trái 28mm | Phải 18mm | Trên 20mm | Dưới 20mm
Font: Times New Roman 12pt | Line-height: 1.65

┌──────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────┐   │
│  │ [Logo 22%] │ TÊN CÔNG TY (41%)    │ Metadata(37%)│   │
│  │            │ ─────────────────    │ Số TL: ...   │   │
│  │            │ TÊN TÀI LIỆU        │ Phiên bản:   │   │
│  │            │                     │ Ngày HL:     │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  TIÊU ĐỀ (center, uppercase, bold)                      │
│  V/v: trích yếu (center, italic)                        │
│                                                          │
│  Kính gửi: ... (bold)                                   │
│                                                          │
│  Nội dung soạn thảo                                     │
│  (justify, Times New Roman 12pt)                        │
│                                                          │
│  ┌──────────────────┬───────────────────────────────┐   │
│  │ Nơi nhận:        │ CHỨC DANH                    │   │
│  │ – Toàn thể NV;   │ [vùng ký 52pt]               │   │
│  │ – Lưu: P.HCNS    │ Họ và Tên                    │   │
│  └──────────────────┴───────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

#### CSS Grid Header Block

```css
/* Header: 3 cột cố định */
.doc-header {
  display: grid;
  grid-template-columns: 21% 41% 38%;
  border: 1pt solid #111;
  page-break-inside: avoid;
}

/* Metadata: label/value 53/47 */
.dh-meta-row {
  display: grid;
  grid-template-columns: 53% 47%;
  border-bottom: 1pt solid #111;
}

/* Fix: mã TL dài không xuống dòng */
.dh-meta-value {
  font-size: 9pt;
  font-weight: bold;
  white-space: nowrap;   /* ← QUAN TRỌNG */
  overflow: hidden;
}
```

### 4.4 Bước 3 — Gửi Link Ký

```
┌──────────────────────────────────────┐
│ TẠO LINK TRÌNH KÝ                    │
│                                      │
│ Hạn ký: [3 ngày / 7 ngày* / 14 / 30]│
│ Xác minh: [Không* / OTP / Tên]       │
│                                      │
│ [Tạo link trình ký]                  │
│                                      │
│ ╔══════════════════════════════════╗ │
│ ║ app.ktt.vn/sign/tb2026-abc123xyz ║ │
│ ║ [📋 Sao chép link] [⬜ QR code]  ║ │
│ ╚══════════════════════════════════╝ │
│                                      │
│ GỬI EMAIL                            │
│ [email@example.com        ] [Gửi]   │
│                                      │
│ TRẠNG THÁI TRÌNH KÝ                  │
│ [NK] Ngụy Kim Thanh · Chờ ký        │
└──────────────────────────────────────┘
```

**Link structure:**
```
https://app.ktt.vn/sign/{token}

Token = JWT {
  document_id: uuid,
  signer_id:   uuid (optional, nếu restrict),
  expires_at:  timestamp,
  scope:       "sign"
}
```

### 4.5 Bước 4 — Màn Hình Ký (Người Nhận)

```
┌──────────────────────────────┬───────────────────────┐
│  TÀI LIỆU (preview A4 68%)  │  KÝ TÀI LIỆU          │
│                              │                       │
│  [A4 thu nhỏ]                │  Tiến trình ký:       │
│  Header KTT                  │  ✓ Trần Thúy Ngọc    │
│  THÔNG BÁO BSC-KPI          │  ● Ngụy Kim Thanh ←  │
│  ...nội dung...              │    (bạn)              │
│                              │                       │
│                              │  [Vẽ tay][Gõ][Upload]│
│                              │                       │
│                              │  ┌─────────────────┐  │
│                              │  │ Canvas vẽ chữ ký│  │
│                              │  └─────────────────┘  │
│                              │  [Xóa]                │
│                              │                       │
│                              │  ☐ Tôi đã đọc và    │
│                              │    đồng ý nội dung   │
│                              │                       │
│                              │  [Từ chối] [Ký ngay] │
└──────────────────────────────┴───────────────────────┘
```

**3 phương thức ký:**

```
VẼ TAY (Canvas)          GÕ TÊN               UPLOAD ẢNH
─────────────────         ────────────────       ──────────────
canvas 2D API             input + live preview   PNG/JPG < 2MB
retina: devicePixelRatio  font: cursive/serif/   DOMPurify
touch support             sans (picker)          max 2MB validate
export: base64 PNG        render to canvas PNG   FileReader API
```

---

## 5. Publish Gate — Cổng Phát Hành

### 5.1 Điều Kiện Publish

```javascript
// Chỉ cho phép publish khi:
const canPublish = (doc) =>
  doc.status === 'completed' &&        // tất cả đã ký
  doc.signed_pdf_url !== null &&       // PDF đã được tạo
  doc.wiki_published === false;        // chưa publish trước đó
```

### 5.2 UI Publish Modal

```
┌──────────────────────────────────────────┐
│ Publish lên Wiki                    [Hủy]│
├──────────────────────────────────────────┤
│ [📄 Tên tài liệu] [✓ Hoàn tất]          │  ← doc preview strip
│                                          │
│ PHẠM VI HIỂN THỊ                        │
│ ┌──────────────┐  ┌──────────────┐      │
│ │ 🔒 Nội bộ   │  │ 🌐 Công khai │*     │
│ │ Chỉ NV đăng │  │ Bất kỳ ai   │      │
│ │ nhập KTT    │  │ có link xem  │      │
│ └──────────────┘  └──────────────┘      │
│                                          │
│ DANH MỤC: [Thông báo chính sách ▼]     │
│                                          │
│ TAGS:                                    │
│ [KPI ✓] [BSC ✓] [2026 ✓] [Nhân sự]    │
│ [Chính sách] [Ban Giám Đốc]             │
│                                          │
│ THÔNG BÁO KHI PUBLISH:                  │
│ ✓ Gửi email toàn thể nhân viên          │
│ ✓ Hiển thị banner thông báo trên wiki   │
│ ☐ Ghim lên đầu trang 7 ngày            │
│                                          │
│ ĐƯỜNG DẪN WIKI:                         │
│ wiki.ktt.vn/thong-bao/bsc-kpi-2026      │  ← auto-generated, editable
│                                          │
├──────────────────────────────────────────┤
│                  [Lưu nháp] [Publish ngay]│
└──────────────────────────────────────────┘
```

### 5.3 Slug URL Generation

```javascript
// Tự động sinh từ tiêu đề
function generateSlug(title, year) {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')   // bỏ dấu
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
    + '-' + year;
}

// "Thông báo BSC – KPI năm 2026" → "thong-bao-bsc-kpi-nam-2026"
// URL: wiki.ktt.vn/thong-bao/thong-bao-bsc-kpi-nam-2026
```

### 5.4 Khi Nhấn "Publish Ngay"

```
1. Validate: status=completed, signed_pdf_url exists
2. Update document: wiki_published=true, wiki_scope, wiki_tags, wiki_slug
3. Create wiki_pages record
4. Trigger notification job:
   → bulk_email(all_employees, template: 'new_announcement')
   → create_notification_banner(expires: 7 days)
5. Response: { success: true, wiki_url: '...' }
6. Redirect: trang wiki vừa publish
```

---

## 6. Wiki Page — Giao Diện Người Đọc

### 6.1 Layout Tổng Thể

```
┌─────────────────────────────────────────────────────────────┐
│ [Logo KTT Wiki]  Thông báo · Chính sách · KPI · Quy trình  │  ← Topbar
│                                                     [🔍 Tìm]│
├─────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────┐              │
│ │ ✓ Tài liệu chính thức đã được BOD ký duyệt│  [BOD đã ký]│  ← Banner
│ │   Ngụy Kim Thanh · Digital · 16/03/2026    │              │
│ └────────────────────────────────────────────┘              │
│                                                             │
│ ┌──────────────────────────────────────┐  ┌──────────────┐ │
│ │ TIÊU ĐỀ BÀI WIKI                    │  │ TÀI LIỆU    │ │
│ │ [badge: Thông báo] [KPI] [BSC] [2026]│  │ 📄 _signed  │ │ ← Sidebar
│ │ Số: TB/... · 16/03/2026             │  │ 📝 .docx    │ │
│ │ ──────────────────────────────────  │  │             │ │
│ │                                      │  │ ✓ XÁC THỰC│ │
│ │ NỘI DUNG TÀI LIỆU                   │  │ NK đã ký   │ │
│ │ (render từ DocSign HTML)             │  │ hash: a3f8 │ │
│ │                                      │  │             │ │
│ │                                      │  │ LỊCH SỬ    │ │
│ │                                      │  │ 09:15 Tạo  │ │
│ │                                      │  │ 14:32 Ký   │ │
│ │                                      │  │ 14:35 Wiki │ │
│ └──────────────────────────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 "BOD Đã Ký" Banner

```html
<!-- Signed document banner — xuất hiện trên MỌI trang wiki từ DocSign -->
<div class="doc-signed-banner">
  <div class="banner-left">
    <div class="banner-icon">✓</div>
    <div>
      <p class="banner-title">Tài liệu chính thức đã được BOD ký duyệt</p>
      <p class="banner-sub">{{ signer.name }} ({{ signer.role }}) · {{ method }} · {{ signed_at }}</p>
    </div>
  </div>
  <span class="badge badge-green">BOD đã ký</span>
</div>
```

```css
.doc-signed-banner {
  background: var(--color-background-secondary);
  border: 0.5px solid var(--color-border-secondary);
  border-left: 3px solid #16a34a;
  border-radius: 0 8px 8px 0;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
```

### 6.3 Sidebar Components

#### Download Card

```html
<div class="dl-card">
  <div class="dl-card-title">Tài liệu đính kèm</div>

  <!-- Luôn link đến SIGNED PDF -->
  <a class="dl-item" href="{{ doc.signed_pdf_url }}" download>
    <span class="dl-icon">📄</span>
    <div class="dl-info">
      <div class="dl-name">{{ doc.file_name }}_signed.pdf</div>
      <div class="dl-size">{{ file_size }} · Bản gốc có chữ ký</div>
    </div>
    <span class="dl-badge">PDF</span>
  </a>

  <!-- Bản soạn thảo (optional) -->
  {% if doc.allow_docx_download %}
  <a class="dl-item" href="{{ doc.docx_url }}" download>
    <span class="dl-icon">📝</span>
    <div class="dl-info">
      <div class="dl-name">{{ doc.file_name }}.docx</div>
      <div class="dl-size">{{ docx_size }} · Bản soạn thảo</div>
    </div>
    <span class="dl-badge">DOCX</span>
  </a>
  {% endif %}

  <div class="dl-count">Đã tải {{ doc.download_count }} lần</div>
</div>
```

#### Signature Proof Card

```html
<div class="sig-proof-card">
  <div class="sig-proof-title">✓ Xác thực chữ ký</div>
  {% for signer in doc.signers %}
  <div class="sig-proof-row">
    <div class="avatar">{{ signer.initials }}</div>
    <div>
      <strong>{{ signer.name }}</strong><br>
      <small>{{ signer.method_label }} · {{ signer.signed_at | format }}</small>
    </div>
    <span class="badge-green-sm">Đã ký</span>
  </div>
  {% endfor %}
  <!-- Hash để verify tính toàn vẹn -->
  <div class="sig-hash">
    Hash: {{ doc.content_hash[:12] }}...
    <a onclick="openVerifyPage()">Xác minh</a>
  </div>
</div>
```

#### Audit Trail Card

```html
<div class="audit-card">
  <div class="audit-title">Lịch sử</div>
  {% for log in doc.audit_logs %}
  <div class="audit-row">
    <span class="audit-time">{{ log.created_at | time }}</span>
    <span class="audit-event">{{ log.event_label }}</span>
  </div>
  {% endfor %}
</div>
```

### 6.4 Các Trường Hợp Đặc Biệt

```
TRƯỜNG HỢP         ← HIỂN THỊ
───────────────────────────────────────
Tài liệu nội bộ    Yêu cầu đăng nhập trước khi xem
Tài liệu công khai  Xem tự do, không cần login
Tài liệu hết hạn   Banner "Tài liệu này đã hết hiệu lực" (amber)
Tài liệu bị thu hồi Banner đỏ + ẩn nội dung (chỉ admins thấy)
PDF chưa sẵn sàng  Spinner + "Đang xử lý file..."
Link download hết hạn Refresh signed URL từ storage
```

---

## 7. Wiki Listing — Danh Sách Thông Báo

### 7.1 Layout Listing Page

```
┌─────────────────────────────────────────────────────────────┐
│ Thông báo nội bộ          [KPI][Chính sách][Nhân sự][2026] │  ← Header + filter
├─────────────────────────────────────────────────────────────┤
│ 🔔 Banner: Thông báo mới — BSC KPI 2026         [Xem ngay] │  ← New banner
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ [📢]  THÔNG BÁO BSC – KPI năm 2026              [new]  │ │
│ │       Công ty thông báo đã hoàn tất hệ thống...         │ │
│ │       [KPI] [BSC] ✓ BOD đã ký  · 16/03/2026 · 24 views│ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ [📋]  Quy chế làm việc năm 2026                        │ │
│ │       ...                                               │ │
│ │       [Chính sách] ✓ BOD đã ký  · 02/01/2026 · 156 views│ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ [📝]  Nội quy thiết bị công ty                   [nháp]│ │  ← draft: mờ
│ │       ...                                               │ │
│ │       [Chờ ký duyệt]                                    │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 Post Card Anatomy

```html
<article class="wiki-post-card" onclick="navigate(post.wiki_url)">

  <!-- Icon theo loại tài liệu -->
  <div class="post-type-icon post-icon--{{ doc.type }}">
    {{ doc.type_icon }}
  </div>

  <div class="post-body">
    <h3 class="post-title">{{ doc.title }}</h3>
    <p class="post-excerpt">{{ doc.content_excerpt | truncate(120) }}</p>

    <div class="post-footer">
      <!-- Tags -->
      {% for tag in doc.wiki_tags %}
        <span class="badge badge-purple">{{ tag }}</span>
      {% endfor %}

      <!-- Signed tick — QUAN TRỌNG: chỉ hiện khi completed -->
      {% if doc.status == 'completed' %}
        <span class="signed-tick">✓ BOD đã ký</span>
      {% elif doc.status == 'draft' %}
        <span class="badge-gray">Bản nháp</span>
      {% endif %}

      <!-- Meta -->
      <span class="post-meta">
        {{ doc.created_at | date }} · {{ doc.wiki_views }} lượt xem
      </span>
    </div>
  </div>

</article>
```

### 7.3 Filter & Search

```
Filter pills: [Tất cả*] [KPI] [Chính sách] [Nhân sự] [Ban Giám Đốc] [2026]

Tìm kiếm: full-text search trên title + content_html + tags
URL state: ?tag=KPI&q=bsc&year=2026
```

---

## 8. Download & Lưu Trữ

### 8.1 File Naming Convention

```
Quy tắc: {DOCTYPE}_{TenLienQuan}_{DDMMYYYY}_signed.pdf

Ví dụ:
  TB_BSC-KPI-2026_16032026_signed.pdf      ← Thông báo
  BBBG_LeThiKimYen_11112025_signed.pdf     ← Biên bản
  HDLD_NguyenVanBinh_01012025_signed.pdf   ← Hợp đồng
  KPI_PhongKinhDoanh_Q1_20032025_signed.pdf

Code:
const fileName = [
  doc.type_code,
  doc.subject_name.replace(/\s+/g, '-'),
  format(doc.completed_at, 'ddMMyyyy'),
  'signed'
].join('_') + '.pdf';
```

### 8.2 Storage Architecture

```
Storage (S3 / GCS / MinIO)
└── /documents
    └── /{document_id}
        ├── original.html           ← HTML normalize A4 gốc
        ├── preview.pdf             ← PDF chưa ký (để preview)
        ├── signed.pdf              ← PDF có chữ ký (FINAL)
        ├── signatures/
        │   ├── {signer_id}_1.png   ← Ảnh chữ ký từng người
        │   └── {signer_id}_2.png
        └── audit.json             ← Log đầy đủ
```

### 8.3 Download URL Security

```javascript
// Signed URL có expiry (không expose URL cố định)
async function getDownloadUrl(documentId, userId) {
  // Kiểm tra quyền
  const doc = await Document.findById(documentId);
  const hasAccess = await checkAccess(userId, doc);
  if (!hasAccess) throw new Error('403 Forbidden');

  // Ghi audit log
  await AuditLog.create({
    document_id: documentId,
    actor_id:    userId,
    event_type:  'DOWNLOADED',
    metadata:    { file: 'signed.pdf' }
  });

  // Tăng download count
  await Document.increment({ download_count: 1 }, { where: { id: documentId }});

  // Trả về signed URL (hết hạn sau 15 phút)
  return storage.getSignedUrl(doc.signed_pdf_path, { expiresIn: '15m' });
}
```

---

## 9. Notification System

### 9.1 Trigger Points

| Sự kiện | Gửi đến | Kênh |
|---------|---------|------|
| Tài liệu gửi trình ký | Người ký | Email + In-app |
| Sắp đến hạn ký (3 ngày) | Người chưa ký | Email |
| Sắp đến hạn ký (1 ngày) | Người chưa ký | Email + Push |
| Ai đó từ chối ký | Người tạo | Email + In-app |
| Tài liệu hoàn tất | Người tạo | Email + In-app |
| Publish lên Wiki | Toàn bộ nhân viên | Email + Banner |
| Link download trong email | Người nhận email | — |

### 9.2 Email Templates

#### Template: Yêu Cầu Ký

```
Subject: [KTT] Yêu cầu ký tài liệu: {doc.title}

Kính gửi {signer.name},

Bạn có tài liệu cần ký:

  📄 {doc.title}
  Số: {doc.code} · Ngày: {doc.date}
  Hạn ký: {deadline}

  [Xem và Ký Ngay →]
  {signing_url}

Link có hiệu lực đến {deadline}. Không cần tài khoản.

Phòng Hành chính – Nhân sự
Công ty TNHH Kiên Thành Tín
```

#### Template: Publish Thông Báo

```
Subject: [KTT] Thông báo mới: {doc.title}

Kính gửi toàn thể nhân viên,

Ban Giám Đốc vừa ban hành thông báo mới:

  📢 {doc.title}
  Số: {doc.code} · {doc.date}
  Ký duyệt bởi: {signers_list}

  [Đọc Thông Báo →]
  {wiki_url}

  [Tải PDF có chữ ký →]
  {signed_pdf_url}

Phòng Hành chính – Nhân sự
```

### 9.3 In-App Banner

```html
<!-- Banner ghim trên đầu wiki (tự ẩn sau 7 ngày hoặc user close) -->
<div class="wiki-announcement-banner" id="newDocBanner">
  <span class="banner-bell">🔔</span>
  <div class="banner-text">
    <strong>Thông báo mới:</strong>
    {{ latest_doc.title }}
    <span class="banner-time">· {{ latest_doc.published_at | timeago }}</span>
  </div>
  <a class="banner-cta" href="{{ latest_doc.wiki_url }}">Xem ngay</a>
  <button class="banner-close" onclick="dismissBanner()">×</button>
</div>
```

---

## 10. Data Model

### 10.1 Bảng `documents`

```sql
CREATE TABLE documents (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title             VARCHAR(500) NOT NULL,
  code              VARCHAR(100),                    -- TB/02/2026/KTT
  type_code         VARCHAR(50),                     -- TB, BBBG, HDLD, KPI
  content_html      TEXT,                            -- Nội dung đã normalize
  content_hash      VARCHAR(64),                     -- SHA-256 để verify

  -- Status
  status            VARCHAR(20) DEFAULT 'draft',     -- draft/pending/...
  created_by        UUID REFERENCES users(id),
  created_at        TIMESTAMP DEFAULT NOW(),
  completed_at      TIMESTAMP,

  -- Files
  signed_pdf_url    VARCHAR(500),
  docx_url          VARCHAR(500),
  download_count    INTEGER DEFAULT 0,

  -- Wiki
  wiki_published    BOOLEAN DEFAULT FALSE,
  wiki_published_at TIMESTAMP,
  wiki_scope        VARCHAR(20),                     -- internal / public
  wiki_slug         VARCHAR(200) UNIQUE,
  wiki_tags         TEXT[],
  wiki_category     VARCHAR(100),
  wiki_views        INTEGER DEFAULT 0,
  wiki_pinned_until TIMESTAMP,

  -- Metadata
  company_id        UUID REFERENCES companies(id)
);
```

### 10.2 Bảng `document_signers`

```sql
CREATE TABLE document_signers (
  id            UUID PRIMARY KEY,
  document_id   UUID REFERENCES documents(id),
  signer_id     UUID REFERENCES users(id),
  signer_order  INTEGER,                    -- thứ tự ký
  role          VARCHAR(50),               -- signer / approver / viewer
  status        VARCHAR(20) DEFAULT 'pending',
  method        VARCHAR(20),               -- draw / type / upload
  signature_url VARCHAR(500),             -- ảnh chữ ký
  signed_at     TIMESTAMP,
  ip_address    INET,
  user_agent    TEXT
);
```

### 10.3 Bảng `audit_logs`

```sql
CREATE TABLE audit_logs (
  id            UUID PRIMARY KEY,
  document_id   UUID REFERENCES documents(id),
  event_type    VARCHAR(50),   -- CREATED/SENT/VIEWED/SIGNED/DECLINED/
                               -- PUBLISHED/DOWNLOADED/REVOKED
  actor_id      UUID REFERENCES users(id),
  actor_name    VARCHAR(200),
  actor_ip      INET,
  actor_device  TEXT,
  metadata      JSONB,         -- { signature_method, hash, reason... }
  created_at    TIMESTAMP DEFAULT NOW()
);
```

### 10.4 Bảng `wiki_pages` (View layer)

```sql
-- Không lưu content riêng, chỉ là metadata + FK sang documents
CREATE TABLE wiki_pages (
  id              UUID PRIMARY KEY,
  document_id     UUID REFERENCES documents(id) UNIQUE,
  slug            VARCHAR(200) UNIQUE NOT NULL,
  scope           VARCHAR(20),           -- internal / public
  category        VARCHAR(100),
  tags            TEXT[],
  published_at    TIMESTAMP,
  pinned_until    TIMESTAMP,
  views           INTEGER DEFAULT 0,
  last_viewed_at  TIMESTAMP
);
```

---

## 11. API Endpoints

### 11.1 DocSign API

```
POST   /api/documents                    Tạo tài liệu mới
GET    /api/documents/:id                Lấy chi tiết
PATCH  /api/documents/:id                Cập nhật draft
POST   /api/documents/:id/submit         Gửi trình ký (draft → pending)
POST   /api/documents/:id/sign           Ký tài liệu
POST   /api/documents/:id/decline        Từ chối ký
GET    /api/documents/:id/download       Download signed PDF
GET    /api/sign/:token                  Public: lấy thông tin để ký (token-based)
```

### 11.2 Wiki API

```
POST   /api/documents/:id/publish        Publish lên wiki
PATCH  /api/wiki/:slug                   Cập nhật wiki metadata (scope, tags...)
GET    /api/wiki                         Danh sách wiki pages (listing)
GET    /api/wiki/:slug                   Chi tiết trang wiki
POST   /api/wiki/:slug/view              Tăng view count
DELETE /api/wiki/:slug/unpublish         Gỡ khỏi wiki (revoke)
```

### 11.3 Response mẫu: Publish to Wiki

```json
// POST /api/documents/uuid/publish
// Body:
{
  "scope": "public",
  "category": "Thông báo chính sách",
  "tags": ["KPI", "BSC", "2026"],
  "notify_employees": true,
  "show_banner": true,
  "pin_days": 0,
  "slug": "thong-bao-bsc-kpi-2026"         // optional override
}

// Response:
{
  "success": true,
  "wiki_url": "https://wiki.ktt.vn/thong-bao/thong-bao-bsc-kpi-2026",
  "notifications_sent": 47,
  "published_at": "2026-03-16T14:35:00Z"
}
```

---

## 12. Developer Checklist

### DocSign Module

```
SOẠN THẢO
  [ ] Editor hỗ trợ: Bold, Italic, Underline, Heading, List, Align, Undo/Redo
  [ ] Paste cleanup: DOMPurify + strip font/color/background inline từ Word
  [ ] Upload DOCX: Mammoth.js → HTML → editor
  [ ] Upload PDF: PDF.js extract text → editor
  [ ] Validate file: type + size (max 10MB)
  [ ] Form fields: loại, số văn bản, tiêu đề, v/v, kính gửi

PREVIEW A4
  [ ] Header grid: 21% | 41% | 38%
  [ ] Mã TL: white-space: nowrap + font-size 9pt
  [ ] Logo: max-height 36pt, object-fit: contain
  [ ] Font: Times New Roman 12pt
  [ ] Lề: left 28mm, right 18mm, top/bottom 20mm
  [ ] Zoom control: 40–100%
  [ ] Checklist hiển thị sidebar

KÝ ONLINE
  [ ] Canvas: retina support (devicePixelRatio), touch support
  [ ] Type-to-sign: live preview, font picker
  [ ] Upload: validate PNG/JPG, max 2MB
  [ ] Consent checkbox: bắt buộc trước khi enable nút ký
  [ ] Từ chối: modal riêng, lý do ≥ 10 ký tự
  [ ] Nút ký chỉ enable khi: có chữ ký + đã tick consent

PDF GENERATION
  [ ] Puppeteer render HTML → PDF (không dùng html2canvas)
  [ ] printBackground: true
  [ ] Margin: top/bottom 20mm, left 28mm, right 18mm
  [ ] Gắn chữ ký vào đúng vị trí sig block
  [ ] File naming: {TYPE}_{Name}_{DDMMYYYY}_signed.pdf
  [ ] Upload lên storage, lưu URL vào documents.signed_pdf_url

AUDIT TRAIL
  [ ] Log mọi sự kiện: CREATED, SENT, VIEWED, SIGNED, DECLINED, DOWNLOADED
  [ ] Lưu: actor_id, actor_ip, user_agent, timestamp
  [ ] Lưu content_hash khi ký (SHA-256 của content_html)
  [ ] Lock document khi status = pending (không cho sửa)
```

### Publish to Wiki

```
GATE
  [ ] Chỉ cho publish khi status = completed
  [ ] Validate signed_pdf_url tồn tại
  [ ] Prevent duplicate publish (wiki_published flag)

MODAL
  [ ] Scope selector: internal / public
  [ ] Category select từ predefined list
  [ ] Tag multi-select (gõ thêm tag mới)
  [ ] Notification checkboxes
  [ ] Slug auto-generate + editable + unique check
  [ ] URL preview real-time

PUBLISH ACTION
  [ ] Update document record
  [ ] Create wiki_pages record
  [ ] Trigger bulk email job (async, không block response)
  [ ] Trigger banner creation
  [ ] Audit log: PUBLISHED
  [ ] Redirect đến trang wiki
```

### Wiki Page

```
HIỂN THỊ
  [ ] "BOD đã ký" banner với tên người ký + ngày
  [ ] Badge theo tags (pill style, màu đồng nhất)
  [ ] Render content_html từ DocSign (sanitize trước khi render)
  [ ] Sidebar: download, sig proof, audit, share

DOWNLOAD
  [ ] Luôn link đến _signed.pdf (không phải bản gốc)
  [ ] Signed URL với expiry 15 phút
  [ ] Log download: audit + increment download_count
  [ ] Hiển thị download count

QUYỀN TRUY CẬP
  [ ] scope=internal: redirect login nếu chưa đăng nhập
  [ ] scope=public: truy cập tự do
  [ ] Revoke: admin có thể gỡ (unpublish), page hiện thông báo thu hồi

SEO (public pages)
  [ ] <title> = doc.title + " - KTT Wiki"
  [ ] <meta description> = doc.content_excerpt
  [ ] Open Graph tags
  [ ] robots: index, follow (public) / noindex (internal)
```

### Notification

```
  [ ] Bulk email: dùng queue (Bull/BullMQ) + SMTP/SES, không gửi synchronous
  [ ] Rate limit: max 500 email/batch, delay 100ms
  [ ] Template: đủ tên tài liệu, số văn bản, link wiki, link download
  [ ] Banner: auto-dismiss sau 7 ngày hoặc user close (localStorage)
  [ ] Unsubscribe link trong email (optional nhưng good practice)
```

---

## Phụ Lục — Quick Reference

### Spacing Print (pt)

```
3pt   → Padding ô metadata nhỏ
4pt   → Padding cell bảng
6pt   → Padding khu vực text
8pt   → Padding khu vực lớn
14pt  → Khoảng cách giữa sections
52pt  → Chiều cao vùng ký tay (tối thiểu)
```

### Border Print (pt)

```
0.5pt → Cell border thường
0.75pt→ Header cell / border quan trọng
1pt   → Document header box ngoài
```

### Z-index Web

```
100 → Dropdown, SearchSelect
200 → Sticky header/panel
300 → Drawer mobile
400 → Modal
500 → Toast/notification
```

### Status Colors

```css
--status-completed: #dcfce7 / #166534;   /* xanh lá */
--status-pending:   #fef3c7 / #92400e;   /* vàng */
--status-inprog:    #eff6ff / #1e40af;   /* xanh dương */
--status-rejected:  #fee2e2 / #991b1b;   /* đỏ */
--status-draft:     #f3f4f6 / #6b7280;   /* xám */
--status-expired:   #f3f4f6 / #9ca3af;   /* xám mờ */
--badge-signed:     #dcfce7 / #166534;   /* BOD đã ký */
```

---

**Tài liệu liên quan:**
- Layout Guidelines v2.3 — Section 29: Print Layout Design
- Layout Guidelines v2.3 — Section 30: Developer Print Guide
- Layout Guidelines v2.3 — Section 31: Online Signing Workflow
- Demo: `esign_composer_demo.html`
- Demo: `BBBG_improved.html`
- Demo: `print_doc_demo.html`
