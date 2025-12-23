<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# cập nhật hoàn chỉnh vào file layout-guidelines-all-in-one.md

```markdown
# Quy Tắc Thiết Kế Layout Web Chuẩn (All-in-One)

Tài liệu này là style-guide tổng cho layout web/app: grid, spacing, alignment, scroll, component patterns (card, form, dropdown, table, tabs, banner, ảnh, tài liệu, button, filter, pagination, textbox) và responsive.[web:24][web:28]

---

## 1. Viewport, Breakpoints & Container

### 1.1 Viewport & Breakpoints

Thiết kế theo responsive với các breakpoint chính.[web:13][web:25]

| Thiết bị | Viewport phổ biến | Breakpoint (min-width) | Gợi ý container max-width |
|----------|-------------------|------------------------|---------------------------|
| Mobile   | 360–414px         | 0–767px                | 100% viewport             [web:9] |
| Tablet   | 768–1023px        | 768px                  | ~960px                    [web:13] |
| Laptop   | 1366x768          | 1024px                 | ~1140px                   [web:13] |
| Desktop  | 1920x1080         | 1200px+                | 1200–1400px               [web:6][web:13] |

**Quy tắc**:  
- Ưu tiên mobile-first (viết CSS từ nhỏ → lớn).[web:25]  
- Dùng `max-width` cho container, `width: 100%` + `margin: 0 auto` để center.[web:6]

### 1.2 Container

```

.container {
max-width: 1200px;
width: 100%;
margin: 0 auto;
padding: 0 20px; /* side padding */
}

```

- Desktop: padding ngang 20–40px.  
- Mobile: có thể giảm còn 12–16px.[web:6][web:31]

---

## 2. Grid System & Baseline Grid

### 2.1 12-Column Grid

Sử dụng 12-column grid cho web.[web:11][web:25]

```

.grid-12 {
display: grid;
grid-template-columns: repeat(12, 1fr);
gap: 24px; /* gutter */
}

```

Ví dụ phân cột:[web:11]

- Sidebar: `grid-column: span 3;`  
- Main content: `grid-column: span 9;`  
- Card list: 3 cards → mỗi card `span 4`.

### 2.2 Baseline Grid & Spacing System

- Chọn **4pt hoặc 8pt grid**:  
  - 4pt: 4, 8, 12, 16, 20, 24, 32, 40, 48px…  
  - 8pt: 8, 16, 24, 32, 40, 48px…[web:29][web:31]
- Tất cả margin/padding/gap nên là bội số của unit đã chọn.[web:31]
- Baseline grid cho text: line-height và spacing dọc align với grid (ví dụ 4 hoặc 8px).[web:28][web:31]

---

## 3. Spacing Rules (Internal & External)

### 3.1 Internal ≤ External Rule

- Padding (khoảng cách trong component) **≤** margin (khoảng cách giữa các component).[web:31]
- Giúp nhóm chính rõ ràng, tránh cảm giác chật chội bên ngoài nhưng “rỗng” bên trong.

### 3.2 Gợi ý spacing

- Item nhỏ (icon + text, badges): 4–8px.  
- Khoảng cách giữa text trong 1 card/section: 8–16px.  
- Khoảng cách giữa các card/items: 16–24px.  
- Khoảng cách giữa các section: 48–80px.[web:27][web:31]

---

## 4. Alignment (Căn chỉnh)

### 4.1 Alignment theo grid

- Toàn bộ heading, body text, form field, card, banner… phải **align theo cột grid** (không trôi lẻ).[web:24][web:28]
- Chọn một “trục dọc” chính (ví dụ left edge container) và align gần như mọi thứ theo đó.

### 4.2 Text alignment

- Nội dung đọc nhiều: `text-align: left`.  
- Hero / đoạn ngắn / quote: có thể `text-align: center`.  
- Hạn chế `text-align: justify` nếu không kiểm soát tốt spacing chữ.[web:26]

### 4.3 Component alignment

Sử dụng Flexbox/Grid cho căn chỉnh.[web:17][web:32]

```

.row {
display: flex;
align-items: center;   /* hoặc baseline */
justify-content: space-between;
}

```

- `align-items: baseline` giúp text trong nhiều box thẳng đáy.  
- `justify-content: space-between` hoặc `center` cho các nhóm button/nav.

---

## 5. Typography & Vertical Rhythm

### 5.1 Typographic scale

Ví dụ hệ typographic (desktop):[web:24][web:28]

- H1: 48px, line-height ~1.2  
- H2: 32px  
- H3: 24px  
- Body: 16px  
- Caption: 14px

### 5.2 Vertical rhythm

- Line-height body: khoảng 1.5–1.6 (thường 24px cho 16px font).[web:28]
- Margin trên/dưới heading và paragraph là bội số line-height để tạo nhịp đều.[web:28]

---

## 6. Scroll & Layout Behavior

### 6.1 Vertical scroll

- Chấp nhận scroll dọc, nhưng chia nội dung thành **section rõ ràng**, mỗi section có padding-top/bottom 48–80px.[web:26]
- Hero đầu trang có thể dùng `min-height: 60–100vh` tùy loại trang.[web:26]
- Header / navbar có thể sticky để navigation luôn sẵn.

### 6.2 Horizontal scroll

- Hạn chế scroll ngang; chỉ dùng cho:
  - Data tables rộng.  
  - Carousel (card, image).[web:33]
- Nếu dùng:
  - Hiển thị rõ hint (arrow, gradient fade, scrollbar).  
  - Trong bảng, header sticky và cột quan trọng (vd: tên) sticky bên trái.[web:33]

---

## 7. Card, List & Multi-column Layouts

### 7.1 Card layout

- Card width tuân theo grid, ví dụ 3 card/hàng: mỗi card `span 4` trên grid 12.[web:24][web:27]
- Padding card: 16–20px; spacing giữa các card: 16–24px.
- Cấu trúc card: image (optional) → title → meta → text → actions, với spacing 8–16px.[web:27]

### 7.2 Multi-column

- Desktop: 2–4 cột cho nội dung; nhiều hơn gây rối.[web:26]
- Tablet: 2 cột.  
- Mobile: 1 cột full width.  
- Không để hàng 1 có 3 card, hàng 2 chỉ 1 card nếu không dùng masonry.

---

## 8. Dropdown, Menu, Tabs, Navigation

### 8.1 Dropdown

- Trigger (input, button) và menu phải align (thường trái–trái trong ngôn ngữ LTR).[web:30]
- Chiều cao mỗi item: 40–48px để click/touch dễ.[web:30]
- Text và icon trong dropdown dùng lưới spacing 4/8px (gap giữa icon và text).[web:30]

### 8.2 Tabs (Tabbar / Tab Component)

Tabs dùng để chuyển đổi giữa các nhóm nội dung liên quan trong cùng một ngữ cảnh mà không đổi trang.[web:24][web:32]

#### 8.2.1 Cấu trúc & Alignment

- Tabs phải **nằm trên cùng** vùng nội dung mà nó điều khiển, thường sát ngay phía trên content area.[web:24]
- Label các tab align theo **cùng baseline**, spacing ngang giữa các tab dùng cùng hệ spacing (vd 16–24px).[web:32]
- Toàn bộ dãy tab align theo grid/container (bắt đầu từ cùng cột với heading/nội dung).[web:28]

Ví dụ:

```

<div class="tabs">
  ```
  <button class="tab tab--active">Tab 1</button>
  ```
  <button class="tab">Tab 2</button>
  <button class="tab">Tab 3</button>
</div>
```
<div class="tab-panel">...</div>
```

```

```

.tabs {
display: flex;
gap: 16px;
border-bottom: 1px solid \#ddd;
}

.tab {
padding: 8px 16px;
background: none;
border: none;
border-bottom: 2px solid transparent;
}

.tab--active {
border-bottom-color: currentColor;
}

```

#### 8.2.2 Spacing & Size

- Padding tab: khoảng 8–12px dọc, 16–24px ngang.[web:32]
- Chiều cao click area tối thiểu: 40–44px để dễ click/tap.[web:9]
- Khoảng cách giữa dãy tab và nội dung bên dưới: 16–24px.[web:32]

#### 8.2.3 States & Responsive Behavior

- Trạng thái:
  - Default: màu chữ bình thường, border/underline mờ hoặc trong suốt.  
  - Active: màu nổi bật + underline/border-bottom rõ + có thể bold nhẹ để phân biệt.[web:32]  
  - Hover/Focus: feedback rõ, focus phải thấy được bằng keyboard.[web:24]
- Responsive:
  - Ít tab (2–3): giữ ngang, giảm padding/gap trên mobile.[web:25]
  - Nhiều tab:  
    - Cho phép scroll ngang (tab list scrollable + hint), **hoặc**  
    - Chuyển sang dropdown/segmented control.[web:32]

#### 8.2.4 Tab Panels

- Mỗi panel nội dung dùng cùng **grid & spacing** như các section khác; không đổi hệ layout chỉ vì đổi tab.[web:24]
- Chỉ hiển thị 1 panel active, panel khác ẩn bằng `display: none` và ARIA phù hợp.[web:32]
- Không dùng tab để che nội dung rất quan trọng mà người dùng cần xem toàn bộ; với nội dung độc lập, dùng trang riêng.[web:26]

### 8.3 Navigation

- Items nav align theo cùng baseline, spacing ngang đều (vd 16–24px).[web:24]
- Active/hover trạng thái consistent (màu, underline, background) theo cùng hệ spacing.[web:32]

---

## 9. Form, Textbox & Table Layout

### 9.1 Textbox / Input

- **Kích thước**:
  - Chiều cao: 40–48px desktop, tương đương button để hàng form đều.[web:32]
  - Padding trong: 8–12px dọc, 12–16px ngang; dùng bội số 4/8px.[web:31]
- **Label & helper**:
  - Label đặt trên input (vertical form) để dễ responsive; khoảng cách label–input: 4–8px.[web:26]
  - Helper/error text đặt dưới input, cách input 4–8px, align trái với text trong input.[web:26]
- **Alignment & grid**:
  - Các input trong một hàng có cùng chiều cao, align baseline; chiều rộng bám grid cột (vd mỗi field chiếm 3–4 cột).[web:24]
- **States**:
  - Normal/Hover/Focus/Error dùng border/màu khác nhau (vd: focus = border primary, error = border đỏ + helper text đỏ).[web:32]

### 9.2 Form tổng thể

- Label + field bám grid; tránh mix nhiều kiểu (label trên và label bên trái) trong cùng form.[web:26]
- Desktop: có thể 2 cột form; mobile: stack 1 cột.  
- Spacing:
  - Giữa label và input: 4–8px.  
  - Giữa các field: 16–24px.  
  - Giữa nhóm field: 24–32px.[web:26]

### 9.3 Data Table

- Cột text align trái, cột số align phải.[web:33]
- Header row sticky khi table dài; cột quan trọng (vd: tên) sticky trái nếu có scroll ngang.[web:33]
- Spacing:
  - Cell padding: 8–16px.  
  - Height row: 40–48px (desktop).  

---

## 10. Button, Filter & Pagination

### 10.1 Buttons & CTAs

- **Kích thước**:
  - Chiều cao: 40–48px desktop, tối thiểu ~44px cho mobile/touch.[web:9]
  - Padding ngang: 12–24px (bội số 4/8px).[web:31]
- **Alignment**:
  - Buttons trong cùng hàng có cùng chiều cao, radius, font, align baseline/center.[web:32]
  - Nhóm button (primary + secondary) đặt bên trái hoặc phải container; spacing giữa button 8–16px.[web:24]
- **States**:
  - Normal / Hover / Active / Disabled có màu và contrast rõ; focus state rõ ràng (outline/border).[web:32]
  - Primary nổi bật nhất; secondary/ghost giảm level nhưng vẫn bám system.

### 10.2 Filter (Bộ lọc)

- **Layout & vị trí**:
  - Filter bar nằm ngay trên nội dung được lọc (list/table), bám grid container.[web:33]
  - Các filter control (dropdown, checkbox, input) nằm trên một row flex, `gap: 8–16px`, cho phép wrap nếu hẹp.[web:32]
- **Kiểu filter**:
  - Filter đơn giản: 1–3 control (search box, dropdown sort, status).
  - Filter nâng cao: mở panel/overlay riêng; bên trong dùng layout form.[web:26]
- **UX rules**:
  - Có nút “Clear/Reset” rõ ràng, thường bên phải hoặc dưới nhóm filter.[web:33]
  - Nếu apply không realtime, dùng nút “Apply” rõ; nếu realtime, phải feedback nhanh (spinner, skeleton).[web:33]

### 10.3 Pagination (Phân trang)

- **Vị trí & alignment**:
  - Đặt dưới list/table, bám width nội dung; align trái, phải hoặc center nhưng consistent toàn hệ thống.[web:33]
- **Kích thước**:
  - Mỗi item (page number, Prev/Next) cao 32–40px, padding 8–12px; khoảng cách giữa items 4–8px.[web:32]
- **Pattern**:
  - Thông thường: Previous, vài số trang xung quanh current, Next; với dataset lớn có thể thêm First/Last.[web:33]
- **States**:
  - Current page nổi bật (background/border đậm), disabled state cho Prev/Next khi không khả dụng.[web:33]
  - Click area đủ lớn, có hover/focus rõ ràng.

---

## 11. Ảnh (Images) & Media

### 11.1 Tỷ lệ & kích thước

- Tỷ lệ gợi ý:
  - Hero/banner: 16:9 hoặc 21:9.  
  - Thumbnail nội dung: 4:3.  
  - Avatar/icon: 1:1.[web:27]
- Sử dụng `object-fit: cover` khi ảnh nằm trong khung cố định.[web:26]

```

.img-cover {
width: 100%;
height: 100%;
object-fit: cover;
}

```

### 11.2 Responsive

- Hình ảnh dùng `max-width: 100%; height: auto;` để không tràn container.[web:25]
- Desktop: ảnh có thể chiếm 1–2 cột bên cạnh text.  
- Mobile: ảnh full width phía trên, text bên dưới.[web:25]

---

## 12. Banner & Hero Sections

### 12.1 Hero

- `min-height: 60–100vh` tùy mục đích (landing, marketing…).[web:26]
- Nội dung chính (heading, subheading, CTA) align theo grid, thường bên trái.[web:24]
- Ảnh/visual có thể:
  - Làm background + overlay gradient.  
  - Nằm trong cột riêng bên phải.

### 12.2 Banner giữa trang

- Là 1 section đầy đủ: padding-top/bottom 48–80px, align theo grid.[web:28]
- Text trong banner theo typography scale chung (không phá hệ font).[web:28]

### 12.3 Overlay text trên ảnh

- Safe area: padding 24–40px vào trong banner, không đặt text sát mép.[web:26]
- Contrast: đảm bảo tỉ lệ tương phản đạt mức đọc được (vd theo WCAG 4.5:1 cho body text).[web:26]

---

## 13. Tài liệu/PDF/Embed (iframe, viewer)

### 13.1 Container & kích thước

- Bọc tài liệu trong container theo grid, max-width = content width (vd 1200px), center bằng `margin: 0 auto`.[web:24]
- Chiều cao khung xem: 60–80vh; nếu dài hơn, cho phép scroll bên trong hoặc mở full page.[web:26]

### 13.2 Scroll & UX

- Tránh nested scroll quá nhỏ; nếu frame có scroll riêng, chiều cao đủ để scrollbar dễ thấy.[web:33]
- Với tài liệu rất dài:
  - Chỉ hiển thị preview (thumbnail, tên, meta).  
  - Có nút “Xem chi tiết / Tải về / Mở trong tab mới”.[web:26]

---

## 14. Responsive Rules & Behavior

### 14.1 Media queries

Ví dụ:

```

/* Mobile-first */
@media (min-width: 768px) {
/* Tablet */
}

@media (min-width: 1024px) {
/* Laptop/Desktop */
}

```

- Quy định rõ ở mỗi breakpoint:
  - Số cột (card, layout chính).  
  - Spacing (padding, gap).  
  - Font-size (có thể tăng nhẹ trên desktop).[web:25][web:32]

### 14.2 Responsive spacing

- Spacing có thể giảm trên mobile (vd 24→16px) nhưng vẫn theo cùng hệ 4/8pt.[web:31][web:32]
- Layout behavior:
  - Side-by-side → stack (2 cột → 1 cột).  
  - 3–4 card/hàng → 1–2 card/hàng.

---

## 15. Global Box Model & Base Styles

```

*,
*::before,
*::after {
box-sizing: border-box;
}

html {
font-size: 16px; /* base */
}

body {
margin: 0;
line-height: 1.6;
}

```

- Dùng `box-sizing: border-box` để padding + border nằm trong width/height, dễ tính layout.[web:12]
- Base font-size 16px để dễ đạt readability, nhất là trên mobile.[web:9]

---

## 16. Layout Checklist (Không Bỏ Sót)

**Grid & Container**  
- [ ] 12-column grid + gutters + margins định nghĩa rõ.[web:25]  
- [ ] Container max-width (vd 1200px) + center.[web:6]

**Spacing**  
- [ ] Dùng hệ 4/8pt, không tự do giá trị lẻ.[web:29][web:31]  
- [ ] Internal spacing ≤ external spacing.[web:31]

**Alignment**  
- [ ] Tất cả text/blocks align theo grid line.  
- [ ] Chọn 1 rule chính (baseline hoặc center) cho component trong cùng nhóm.[web:28]

**Typography**  
- [ ] H1–H3–body scale rõ, line-height và margin dọc tạo vertical rhythm.[web:24][web:28]

**Scroll**  
- [ ] Sections có padding-top/bottom rõ, scroll dọc mượt.  
- [ ] Horizontal scroll chỉ khi cần (table/carousel) + hint + sticky header/column.[web:26][web:33]

**Components**  
- [ ] Card, list, form, dropdown, table, tabs, filter dùng chung spacing & grid.[web:27][web:30][web:32][web:33]  
- [ ] Dropdown align với trigger, item height 40–48px.[web:30]  
- [ ] Tabs align baseline, state rõ ràng, responsive tốt.[web:32]  
- [ ] Buttons: size, spacing, states thống nhất.[web:32]  
- [ ] Inputs/Textbox: label, helper, error, height consistent.[web:26][web:32]  
- [ ] Pagination: pattern, sizing, placement rõ ràng.[web:33]

**Media**  
- [ ] Ảnh theo tỷ lệ chuẩn (16:9, 4:3, 1:1) + `max-width: 100%; object-fit: cover` khi cần.[web:27][web:26]  
- [ ] Banner/Hero align theo grid, min-height hợp lý, overlay text có safe area + contrast.[web:24][web:26]

**Embed/Tài liệu**  
- [ ] Frame trong container, 60–80vh chiều cao, tránh nested scroll quá nhỏ.[web:24][web:33]  
- [ ] Có đường dẫn xem chi tiết cho tài liệu dài.[web:26]

**Responsive**  
- [ ] Breakpoints + behavior của layout, cards, forms, navbar, tabs, filters được mô tả rõ.[web:25][web:32]
```

Bạn lưu nội dung này thành `layout-guidelines-all-in-one.md` để làm chuẩn base cho mọi project.

