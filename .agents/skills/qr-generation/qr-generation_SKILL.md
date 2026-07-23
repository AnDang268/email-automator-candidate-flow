---
name: qr-generation
description: Use this skill for QR label printing (in tem QR, tem nhãn mã QR), bulk label printing (in hàng loạt, /bulk-printing), label template/preset config (printing_templates), drag-and-drop field reordering on the label (kéo thả sắp xếp field, đổi thứ tự field hiển thị/QR), and troubleshooting layout issues - text bị tràn, QR đè chữ, label bị lệch, font tiếng Việt lỗi khi xuất PDF, máy in nhiệt/XPrinter sai khổ giấy. Also trigger for code-level work on this feature - querying/modifying printing_templates / printing_products in Supabase (PostgreSQL), debugging the bulk print data flow, fixing jsPDF Unicode/Vietnamese font rendering, implementing the label-overflow validation rule, or building a sortable drag-and-drop UI for content_fields/display_fields. Covers the email-automator-candidate-flow project - React + Vite + TypeScript frontend on Supabase/PostgreSQL (NOT C#/.NET/SQL Server) - trigger even if the user's usual stack differs, since this feature is self-contained.
---

# Kỹ thuật & Nghiệp vụ: Tính năng In Tem mã QR

> ⚠️ **Lưu ý quan trọng về stack**: Tính năng này thuộc dự án `email-automator-candidate-flow` — **React + Vite + TypeScript (Frontend) + Supabase/PostgreSQL (Backend)**. Đây **không phải** hệ thống C#/.NET + SQL Server. Không có Stored Procedure, không có XML, không có OPENJSON. Toàn bộ business logic của tính năng in tem nằm ở Frontend, gọi trực tiếp Supabase Client SDK xuống PostgreSQL qua PostgREST. Nếu người dùng quen làm việc với SQL Server/SP, đừng áp đặt pattern đó vào skill này — hãy dùng đúng pattern Supabase bên dưới.

Tài liệu này dùng cho 2 mục đích:

1. **Support/hướng dẫn** — khi người dùng hỏi cách dùng UI (`/bulk-printing`, QR Generation Settings).
2. **Code/debug** — khi người dùng cần đụng vào DB schema, query Supabase, sửa logic render, hoặc fix lỗi font PDF.

---

## 1. Tổng quan tính năng

Hệ thống cho phép in tem nhãn QR hàng loạt cho sản phẩm/lô hàng trong kho. Người dùng tùy chỉnh kích thước tem, cỡ chữ, margin, kích thước QR, căn lề — lưu thành **template** (preset) để dùng lại. Hai hình thức xuất:

1. **In trực tiếp từ trình duyệt (Browser Print)** — CSS `@media print`, tối ưu cho máy in nhiệt (XPrinter). Component liên quan: `PrintLayoutXPrinter.tsx`.
2. **Xuất PDF** — dùng `jsPDF`, render theo đúng config đã lưu. Component liên quan: `LiveLabelPreview.tsx` (preview) phải khớp 100% với logic render PDF.

---

## 2. Kiến trúc dữ liệu (Supabase/PostgreSQL)

### 2.1 Bảng `printing_templates`

Lưu cấu hình mẫu tem. Migration nằm ở `supabase/migrations/`.

| Cột                               | Kiểu       | Ý nghĩa                                                                             |
| --------------------------------- | ---------- | ----------------------------------------------------------------------------------- |
| `id`                              | UUID       | Khóa chính                                                                          |
| `name`                            | TEXT       | Tên mẫu tem (ví dụ `50x50mm Double Label`)                                          |
| `label_width`                     | INTEGER    | Chiều rộng tem (mm)                                                                 |
| `label_height`                    | INTEGER    | Chiều cao tem (mm)                                                                  |
| `paper_width`                     | TEXT       | Khổ giấy in (`105mm`, `A4`, hoặc `auto`)                                            |
| `content_fields`                  | **TEXT[]** | Trường mã hóa vào QR — mảng PostgreSQL native, ví dụ `{sku,lot_no}`                 |
| `display_fields`                  | **TEXT[]** | Trường hiển thị chữ dưới QR — mảng PostgreSQL native, ví dụ `{product_name,lot_no}` |
| `margin_top` / `margin_bottom`    | INTEGER    | Lề trên/dưới (mm)                                                                   |
| `horizontal_gap` / `vertical_gap` | INTEGER    | Khoảng cách giữa các tem (mm)                                                       |
| `qr_size`                         | INTEGER    | Kích thước QR (mm), slider 15–45mm                                                  |
| `vertical_align`                  | TEXT       | `start` \| `center` \| `end`                                                        |
| `text_align`                      | TEXT       | `left` \| `center` \| `right`                                                       |
| `font_size_scale`                 | NUMERIC    | Hệ số nhân cỡ chữ tổng thể, 0.7x–1.5x                                               |
| `display_text_font_size`          | INTEGER    | Cỡ chữ cơ sở (px), mặc định `9`, slider 6–16px                                      |
| `max_lines`                       | INTEGER    | Số dòng tối đa cho tên sản phẩm                                                     |
| `is_system`                       | BOOLEAN    | Mẫu hệ thống — UI ẩn nút sửa/xóa, **nhưng DB không chặn** (xem §6)                  |

**Quan trọng — `TEXT[]` là mảng PostgreSQL thật, không phải JSON string:**

- Supabase SDK trả về thẳng `string[]` ở Frontend (`contentFields = ["sku", "lot_no"]`), **không cần `JSON.parse()`**.
- Khi viết SQL trực tiếp (migration, query thủ công), dùng cú pháp mảng Postgres: `'{sku,lot_no}'::text[]`, không phải JSON string `'["sku","lot_no"]'`.
- Nếu thấy lỗi `malformed array literal` → đang nhầm cú pháp JSON string vào cột `TEXT[]`.

### 2.2 Bảng `printing_products`

Nguồn dữ liệu sản phẩm để render tem (sku, lot_no, product_name, production_date, expiry_date, origin, po_number, packaging_spec, serial_no, print_qty, ...). Không có Stored Procedure riêng — Frontend query trực tiếp.

```typescript
// Lấy data để in — gọi 1 lần, trả đủ field cần render
const { data, error } = await supabase
  .from("printing_products")
  .select("*")
  .in("id", idsToFetch);
```

`idsToFetch` được build từ:

- `selectedItems` — sản phẩm người dùng tick checkbox trên UI.
- Nếu không tick gì → fallback: tất cả sản phẩm **đang hiển thị trên trang hiện tại** có `print_qty > 0`.

Danh sách hiển thị ban đầu đã được lọc theo: `searchTerm`, `selectedGroup`, `selectedLot`, `selectedWarehouse`, `selectedNote`, `fromDate`/`toDate`. Page size mặc định **100 sản phẩm/trang** — đây cũng là giới hạn thực tế cho 1 lượt in (chưa có giới hạn cứng chặn ở UI, nhưng số lượng phụ thuộc dữ liệu đã tải).

> Vì không dùng Stored Procedure/XML, khi cần thêm logic lọc/tính toán phức tạp, ưu tiên thêm filter ở câu query Supabase (`.eq()`, `.gte()`, `.lte()`, `.ilike()`) hoặc viết PostgreSQL function/view nếu logic dùng lại nhiều nơi — không build pattern SP+XML vào dự án này.

---

## 3. Quy trình thiết lập & căn chỉnh tem (hướng dẫn người dùng)

### Bước 1: Mở bảng thiết lập

- Vào **In Tem QR Hàng Loạt** (`/bulk-printing`).
- Nhấn icon **Thiết lập** (góc trên phải) → mở **QR Generation Settings**.

### Bước 2: Kích thước vật lý

- **Label Width / Height**: kích thước thực tế con tem (ví dụ `50mm x 50mm`).
- **Paper Width**: `105mm`/`auto` cho máy in nhiệt cuộn liên tục; `A4` cho giấy decal.
- **Margins & Gaps**: khớp với khe hở thực tế của cuộn nhãn.

### Bước 3: Nội dung & cỡ chữ

- **QR Code Size**: 15–45mm, không để đè lên chữ phía dưới.
- **Display Font Size**: 6–16px.
- **Text/Vertical Alignment**: căn lề chữ và căn dọc toàn bộ nội dung.
- **Live Preview**: quan sát cột bên phải — đổi tức thì theo slider.
  - Nếu chữ bị cắt/`...` → giảm Display Font Size hoặc tăng Label Height (xem công thức validate ở §5).

### Bước 4: Lưu mẫu (Presets)

- **Save New Template** để lưu cấu hình mới; **Save & Close** để áp dụng không lưu mới.

## 4. In ấn thực tế (Browser Print)

1. **Paper Size**: chọn `User Defined`/kích thước nhãn tương ứng máy in (XPrinter).
2. **Margins**: đặt **None** trong dialog in Chrome/Edge — tránh browser tự chừa lề.
3. **Scale**: **Default/100%** — tuyệt đối không chọn _Fit to page_ (sẽ làm sai kích thước mm vật lý).

---

## 5. Công thức validate kích thước/layout (chống tràn tem)

Chưa có ràng buộc tự động chặn lưu ở Backend — người dùng hiện dựa hoàn toàn vào Live Preview. Quy tắc đề xuất dưới đây nên áp dụng ở **Frontend trước khi lưu template**, và có thể nhúng thêm ở DB (constraint hoặc check trong Edge Function) nếu muốn chặn cứng:

```
Height_QR + Margin_Top + Margin_Bottom + Padding + Σ(Lines × LineHeight) ≤ Label_Height
```

Quy đổi cụ thể (đơn vị mm):

- `Height_QR` = `qr_size` (mm), lấy trực tiếp.
- `Margin_Top + Margin_Bottom` = `margin_top + margin_bottom` (mm).
- Chiều cao phần text: `Số dòng × (Cỡ chữ px / 3.78) × 1.1` — hệ số `3.78` là tỉ lệ quy đổi px→mm (96 DPI), `1.1` là line-height factor.

Cỡ chữ thực tế áp dụng cho cả Preview và PDF (đảm bảo khớp 100%):

```
fontSize = display_text_font_size × font_size_scale × autoShrink
```

- `font_size_scale`: hệ số nhân tổng thể, 0.7x–1.5x.
- `autoShrink = 0.9` nếu `product_name` dài hơn 45 ký tự (tự động co chữ để tránh tràn), ngược lại `= 1`.

**Hàm validate mẫu (TypeScript, dùng trước khi gọi `insert`/`update` vào `printing_templates`):**

```typescript
interface LabelConfig {
  labelHeight: number; // mm
  qrSize: number; // mm
  marginTop: number; // mm
  marginBottom: number; // mm
  displayTextFontSize: number; // px
  fontSizeScale: number;
  maxLines: number;
  productNameLength?: number;
}

function validateLabelLayout(cfg: LabelConfig): {
  valid: boolean;
  usedHeight: number;
  message?: string;
} {
  const autoShrink = (cfg.productNameLength ?? 0) > 45 ? 0.9 : 1;
  const fontSizeMm =
    (cfg.displayTextFontSize * cfg.fontSizeScale * autoShrink) / 3.78;
  const textHeight = cfg.maxLines * fontSizeMm * 1.1;
  const padding = 1; // mm, khoảng đệm cố định giữa QR và text

  const usedHeight =
    cfg.qrSize + cfg.marginTop + cfg.marginBottom + padding + textHeight;

  if (usedHeight > cfg.labelHeight) {
    return {
      valid: false,
      usedHeight,
      message: `Bố cục vượt quá chiều cao tem: cần ${usedHeight.toFixed(1)}mm nhưng label_height chỉ có ${cfg.labelHeight}mm. Hãy giảm Display Font Size, giảm max_lines, hoặc tăng Label Height.`,
    };
  }
  return { valid: true, usedHeight };
}
```

---

## 6. Encode/Render nội dung (`content_fields` / `display_fields`)

- **content_fields** → nối các giá trị bằng ký tự phân tách cấu hình tại `qrConfig.separator` (mặc định `|`):
  `SKU12345|LOT20260628`
- **display_fields** → render theo đúng thứ tự trong mảng.

> ⚠️ **Hành vi cũ (trước khi có kéo thả sắp xếp ở §11)**: `product_name` và `lot_no` từng được ưu tiên render trước (đậm, to hơn) bất kể vị trí trong mảng — logic nằm trong `PrintLayoutXPrinter.tsx` và `LiveLabelPreview.tsx`. Ngoại lệ này **đã bị loại bỏ** khi triển khai kéo thả, vì nó mâu thuẫn với việc người dùng tự sắp xếp thứ tự (kéo `lot_no` xuống cuối nhưng UI vẫn hiển thị lên đầu). Nếu dự án của bạn **chưa** triển khai kéo thả, ngoại lệ cứng này vẫn còn tồn tại trong code — kiểm tra `PrintLayoutXPrinter.tsx` trước khi giả định hành vi nào đang chạy thật.

```typescript
function buildQrContent(
  product: Record<string, any>,
  contentFields: string[],
  separator = "|",
): string {
  return contentFields.map((f) => product[f] ?? "").join(separator);
}

// Render display_fields đúng thứ tự mảng — không còn ngoại lệ ưu tiên field nào
function renderDisplayFields(
  product: Record<string, any>,
  displayFields: string[],
) {
  return displayFields.map((field) => ({
    field,
    value: product[field] ?? "",
    // Vẫn có thể giữ style riêng cho product_name mà không đổi vị trí render:
    emphasize: field === "product_name",
  }));
}
```

---

## 7. Xuất PDF — xử lý font Unicode tiếng Việt (jsPDF)

**Vấn đề**: jsPDF mặc định dùng font chuẩn (`Helvetica`) — không hỗ trợ dấu tiếng Việt, gây lỗi ô vuông `□` hoặc mất dấu khi export.

**Cách xử lý — nhúng font Unicode custom:**

```typescript
import { jsPDF } from "jspdf";
import { robotoFontBase64 } from "./fonts/roboto-base64"; // font .ttf đã convert base64

const doc = new jsPDF();
doc.addFileToVFS("Roboto-Regular.ttf", robotoFontBase64);
doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
doc.setFont("Roboto");

// Chuẩn hóa chuỗi trước khi render — bắt buộc để tránh lỗi dấu tách rời
const safeText = text.normalize("NFC");
doc.text(safeText, x, y);
```

**Lưu ý bắt buộc:**

- Luôn gọi `.normalize('NFC')` trên mọi chuỗi tiếng Việt trước khi đưa vào `doc.text()` — một số nguồn dữ liệu (copy-paste, một số hệ điều hành) lưu chuỗi ở dạng **NFD** (dấu tách rời ký tự gốc), khiến jsPDF render sai.
- Font base64 nên convert 1 lần (build-time hoặc script riêng), không convert runtime để tránh chậm khi in hàng loạt.
- Nếu cần bold cho `product_name`/`lot_no`, phải nhúng thêm file font `-Bold.ttf` riêng và `addFont()` với style `'bold'` — jsPDF không tự suy ra bold từ font normal.

---

## 8. Quyền & cơ chế `is_system`

**Hiện trạng:**

- Chặn sửa/xóa mẫu `is_system = true` **chỉ ở tầng UI** (ẩn nút Edit/Delete).
- **DB chưa chặn**: RLS policy hiện cho phép cả `anon` và `authenticated` insert/update/delete tự do trên `printing_templates` — đây là lỗ hổng nếu người dùng gọi trực tiếp Supabase API/SDK (bypass UI) thì vẫn sửa/xóa được mẫu hệ thống.
- Chưa có role/permission riêng (Admin) để override.

**Đề xuất nếu cần chặn cứng** (RLS policy mẫu — chỉ áp dụng khi được yêu cầu code, không tự ý chạy migration):

```sql
-- Chặn update/delete khi is_system = true, trừ khi có claim admin riêng
create policy "block_system_template_mutation"
on printing_templates
for update using (
  is_system = false or auth.jwt() ->> 'role' = 'admin'
);
```

---

## 9. Kéo thả sắp xếp thứ tự field (`content_fields` / `display_fields`)

**Phạm vi**: chỉ đổi **thứ tự phần tử trong mảng** (sort), không phải đặt vị trí tự do (x, y) trên canvas tem. Vì `content_fields`/`display_fields` đã là `TEXT[]` có thứ tự sẵn trong Postgres, tính năng này **không cần đổi schema** — chỉ cần UI kéo thả + ghi lại mảng theo thứ tự mới.

**Thư viện đề xuất: `@dnd-kit/sortable`** (kèm `@dnd-kit/core`, `@dnd-kit/utilities`). Lý do chọn so với các lựa chọn khác:

| Lựa chọn                   | Đánh giá                                                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **`@dnd-kit/sortable`** ✅ | TypeScript-first, hỗ trợ touch (quan trọng nếu dùng tablet) và kéo bằng bàn phím (accessibility), nhẹ, phù hợp đúng bài toán sort-list. |
| `react-dnd`                | Dùng HTML5 Drag API, dễ lỗi trên touch/mobile, API nặng hơn mức cần cho 1 list đơn giản.                                                |
| `react-sortablejs`         | Cũng ổn, nhưng TypeScript support kém hơn `dnd-kit`.                                                                                    |
| Konva/Fabric (canvas)      | Chỉ cần khi đặt vị trí tự do x/y — không áp dụng cho yêu cầu sort-order này.                                                            |

```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

**Component kéo thả sắp xếp:**

```tsx
// FieldOrderEditor.tsx — dùng chung cho display_fields hoặc content_fields
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const FIELD_LABELS: Record<string, string> = {
  product_name: "Tên sản phẩm",
  sku: "SKU",
  lot_no: "Số lô",
  production_date: "Ngày sản xuất",
  expiry_date: "Ngày hết hạn",
  origin: "Xuất xứ",
};

function SortableFieldItem({ id }: { id: string }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="flex items-center gap-2 p-2 mb-1 bg-white border rounded cursor-grab active:cursor-grabbing"
    >
      <span className="text-gray-400">⠿</span>
      <span>{FIELD_LABELS[id] ?? id}</span>
    </div>
  );
}

interface Props {
  fields: string[]; // display_fields hoặc content_fields hiện tại, có thứ tự
  onChange: (newOrder: string[]) => void; // callback lưu lại thứ tự mới
}

export function FieldOrderEditor({ fields, onChange }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = fields.indexOf(active.id as string);
    const newIndex = fields.indexOf(over.id as string);
    onChange(arrayMove(fields, oldIndex, newIndex));
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={fields} strategy={verticalListSortingStrategy}>
        {fields.map((f) => (
          <SortableFieldItem key={f} id={f} />
        ))}
      </SortableContext>
    </DndContext>
  );
}
```

**Lưu thứ tự mới vào Supabase** — chỉ update mảng, SDK tự serialize đúng kiểu Postgres array, không cần đổi gì ở DB:

```typescript
async function saveFieldOrder(
  templateId: string,
  column: "display_fields" | "content_fields",
  newOrder: string[],
) {
  const { error } = await supabase
    .from("printing_templates")
    .update({ [column]: newOrder })
    .eq("id", templateId);

  if (error) console.error("Lưu thứ tự field thất bại:", error.message);
}
```

**Việc bắt buộc phải làm kèm theo**: bỏ ngoại lệ ưu tiên `product_name`/`lot_no` trong logic render (xem cảnh báo ở §6) — nếu không, kéo thả sẽ không có tác dụng thấy được trên tem vì 2 field này vẫn bị kéo lên đầu bất kể người dùng sắp xếp gì.

**Áp dụng cho cả `content_fields`**: dùng đúng `FieldOrderEditor`, chỉ đổi `column` truyền vào `saveFieldOrder` — không cần component riêng cho QR content vs. display text.

---

## 10. Xử lý sự cố (Troubleshooting)

| Hiện tượng                                                | Nguyên nhân                                                             | Cách sửa                                                                                                         |
| --------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Chữ đè lên mã QR                                          | `qr_size` quá lớn hoặc `margin_top` quá cao                             | Giảm QR size hoặc tăng `label_height`                                                                            |
| Chữ mất/hiện `...`                                        | Vượt `max_lines`, hoặc layout vượt công thức ở §5                       | Giảm `display_text_font_size`, giảm `max_lines`, bớt field trong `display_fields`                                |
| Lệch biên sau mỗi tem                                     | `vertical_gap`/margin không khớp cuộn nhãn thật                         | Kiểm tra lại thông số khe hở; calibrate máy in (gap sensor)                                                      |
| PDF lỗi font tiếng Việt (ô vuông/mất dấu)                 | jsPDF dùng font Helvetica mặc định, hoặc chuỗi ở dạng NFD               | Nhúng font Unicode theo §7, normalize NFC                                                                        |
| Sửa/xóa được mẫu `is_system` qua API                      | RLS chưa chặn ở DB, chỉ ẩn ở UI                                         | Thêm RLS policy như §8 nếu cần chặn cứng                                                                         |
| Lỗi `malformed array literal` khi insert `content_fields` | Đang truyền JSON string thay vì cú pháp mảng Postgres                   | Dùng `'{a,b}'::text[]` hoặc để Supabase SDK tự serialize từ `string[]`                                           |
| Kéo thả xong nhưng tem không đổi vị trí hiển thị          | Ngoại lệ ưu tiên `product_name`/`lot_no` ở §6 vẫn còn trong code render | Bỏ logic `prioritized`/`rest` cũ trong `PrintLayoutXPrinter.tsx`, render thẳng theo `displayFields.map()` như §9 |

---

## 11. Tóm tắt nhanh — khi nào dùng phần nào

- Người dùng hỏi **"sao chữ bị tràn"**, **"cài tem sao"** → dùng §3, §4, §10.
- Người dùng cần **viết code chặn validate trước khi lưu template** → dùng §5.
- Người dùng cần **debug query lấy data in hàng loạt** → dùng §2.2.
- Người dùng báo **lỗi font PDF tiếng Việt** → dùng §7.
- Người dùng hỏi **bảo mật/quyền sửa template hệ thống** → dùng §8.
- Người dùng muốn **kéo thả sắp xếp thứ tự field hiển thị/QR** → dùng §9.
