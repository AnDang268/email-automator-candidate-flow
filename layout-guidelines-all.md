<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# bổ sung đầy đủ vào nữa. cho full nhé

Các quy định về **radio/checkbox/toggle** sẽ nằm trong nhóm Form/Selection Controls. Dưới đây là **bản .md đầy đủ đã bổ sung**, bạn có thể dùng thay thế file cũ.

```markdown
# Quy Tắc Thiết Kế Layout Web Chuẩn (All-in-One)

Tài liệu này là style-guide tổng cho layout web/app: grid, spacing, alignment, scroll, selection controls, component patterns (card, form, dropdown, table, tabs, banner, ảnh, tài liệu, button, filter, pagination, textbox) + color system và responsive.[web:24][web:28][web:34]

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
- Mobile-first (CSS từ nhỏ → lớn).[web:25]  
- Container dùng `max-width`, `width: 100%`, `margin: 0 auto` để center.[web:6]

### 1.2 Container

```

.container {
max-width: 1200px;
width: 100%;
margin: 0 auto;
padding: 0 20px;
}

```

- Desktop: padding 20–40px.  
- Mobile: 12–16px.[web:6][web:31]

---

## 2. Grid System & Baseline Grid

### 2.1 12-Column Grid

```

.grid-12 {
display: grid;
grid-template-columns: repeat(12, 1fr);
gap: 24px;
}

```

Ví dụ: sidebar 3 cột, nội dung 9 cột; 3 card/hàng → mỗi card span 4.[web:11][web:25]

### 2.2 Baseline Grid & Spacing System

- Chọn **4pt hoặc 8pt grid** cho toàn hệ: 4, 8, 12, 16, 24, 32, 40, 48px…[web:29][web:31]
- Margin/padding/gap luôn là bội số unit đã chọn.[web:31]
- Baseline cho text: line-height + spacing dọc align với grid (4/8px).[web:28][web:31]

---

## 3. Spacing Rules (Internal & External)

### 3.1 Internal ≤ External

- Padding (trong component) **≤** margin (giữa component).[web:31]

### 3.2 Gợi ý spacing

- Icon+text nhỏ: 4–8px.  
- Giữa các dòng text/các block nhỏ trong card: 8–16px.  
- Giữa các card/items: 16–24px.  
- Giữa các section: 48–80px.[web:27][web:31]

---

## 4. Alignment (Căn chỉnh)

### 4.1 Theo grid

- Tất cả heading, text, form field, card, banner… phải bám cột grid.[web:24][web:28]
- Chọn 1 trục dọc chính (left edge container) và align phần lớn thành phần theo đó.

### 4.2 Text alignment

- Nội dung đọc nhiều: `text-align: left`.  
- Hero/đoạn ngắn: có thể center.  
- Justify hạn chế dùng.[web:26]

### 4.3 Component alignment

```

.row {
display: flex;
align-items: center;   /* hoặc baseline */
justify-content: space-between;
}

```

- `align-items: baseline` để text trong nhiều box thẳng đáy.  
- `justify-content: space-between` / `center` cho nav, button group.[web:17][web:32]

---

## 5. Typography & Vertical Rhythm

### 5.1 Typographic scale (gợi ý)

- H1: 48px, line-height ~1.2  
- H2: 32px  
- H3: 24px  
- Body: 16px  
- Caption: 14px[web:24][web:28]

### 5.2 Vertical rhythm

- Line-height body ~1.5–1.6 (24px cho 16px font).[web:28]
- Margin trên/dưới heading, paragraph là bội số line-height.[web:28]

---

## 6. Scroll & Layout Behavior

### 6.1 Vertical scroll

- Chia content thành section rõ, padding-top/bottom mỗi section 48–80px.[web:26]
- Hero có thể `min-height: 60–100vh`.  
- Header/nav có thể sticky.

### 6.2 Horizontal scroll

- Chỉ dùng cho table rộng, carousel.[web:33]
- Phải có hint (arrow, gradient, scrollbar) + sticky header/cột quan trọng.[web:33]

---

## 7. Card, List & Multi-column

### 7.1 Card

- Card bám grid (vd 3 card/hàng → mỗi card span 4).[web:24][web:27]
- Padding card: 16–20px; gap cards: 16–24px.
- Cấu trúc: image → title → meta → text → actions, spacing 8–16px.[web:27]

### 7.2 Multi-column

- Desktop: 2–4 cột nội dung.[web:26]
- Tablet: 2 cột.  
- Mobile: 1 cột.  
- Không để hàng trên 3 card, hàng dưới 1 card (trừ masonry).

---

## 8. Dropdown, Tabs, Navigation

### 8.1 Dropdown

- Trigger (input/button) và menu align trái–trái (LTR).[web:30]
- Item height: 40–48px, spacing icon–text 8px.[web:30]
- Menu nằm ngay dưới trigger, cách 4–8px.

### 8.2 Tabs

- Tabs ở trên vùng nội dung, sát content area.[web:24][web:32]
- Label tab align baseline, gap 16–24px, bám grid container.[web:28]

```

.tabs {
display: flex;
gap: 16px;
border-bottom: 1px solid \#ddd;
}
.tab {
padding: 8px 16px;
border: none;
background: none;
border-bottom: 2px solid transparent;
}
.tab--active {
border-bottom-color: currentColor;
}

```

- Height click area: 40–44px; khoảng cách tabs → content: 16–24px.[web:9][web:32]
- States: default / active / hover / focus rõ ràng; focus thấy được bằng keyboard.[web:24][web:32]
- Nhiều tab: cho scroll ngang có hint hoặc chuyển sang dropdown/segmented control.[web:32]
- Panel nội dung dùng layout & spacing như section khác; chỉ 1 panel visible.[web:24][web:32]

### 8.3 Navigation

- Item nav align baseline, spacing 16–24px.[web:24]
- Active/hover consistent theo color system.[web:32]

---

## 9. Form, Textbox, Selection Controls & Table

### 9.1 Textbox / Input

- Height: 40–48px (match button).[web:32]
- Padding: 8–12px dọc, 12–16px ngang.[web:31]
- Label trên input, cách 4–8px; helper/error text bên dưới, cách 4–8px, align trái.[web:26]
- States: normal / hover / focus / error rõ ràng về border/màu.[web:32]

### 9.2 Form tổng thể

- Label + field bám grid; tránh mix label trên/trái trong cùng form.[web:26]
- Desktop: có thể 2 cột; mobile: stack 1 cột.
- Spacing:
  - Label–input: 4–8px.  
  - Giữa field: 16–24px.  
  - Giữa nhóm field: 24–32px.[web:26]

### 9.3 Selection Controls (Radio, Checkbox, Toggle)

**Radio button** – chọn **1 trong nhiều**:[web:32][web:41]  
- Dùng khi các lựa chọn **mutually exclusive**, chỉ được chọn duy nhất 1 option trong nhóm.  
- Phù hợp khi số lựa chọn ít (2–5): giới tính, phương thức thanh toán, dạng view (Newest/Popular…).  
- Tất cả radio trong nhóm phải có **group label** rõ ràng, đặt phía trên; các radio con align theo một cột.[web:24]  
- Không dùng radio nếu vẫn cho phép chọn nhiều option.

**Checkbox** – chọn **0, 1 hoặc nhiều**:[web:32]  
- Dùng khi user có thể chọn nhiều option độc lập (filter trạng thái, nhiều tag, nhiều quyền…).  
- Checkbox đơn lẻ (1 cái) dùng cho “đồng ý điều khoản”, “bật tính năng”.  
- Nếu có “Select all”, checkbox đó nên nằm trên cùng, rõ ràng và có trạng thái indeterminate khi chỉ chọn 1 phần.[web:33]

**Toggle / Switch / Segmented control**:[web:32][web:41]  
- Toggle/Switch: dùng cho ON/OFF một setting, thường áp dụng ngay lập tức; không dùng cho action phá hoại (delete…).  
- Segmented control (group button): logic giống radio (chọn 1), dùng để chuyển mode như “List / Grid”, “Day / Week / Month”.  
- Các segment phải cùng size/height, spacing 0–4px giữa segments, rõ state selected.

**Quy tắc chung**:[web:32][web:41]  
- Chỉ dùng **1 kiểu control** cho cùng loại lựa chọn trong một màn hình (không mix radio/checkbox/toggle cho cùng concept).  
- Mỗi control luôn có label rõ (không chỉ icon); nhóm control có group label.  
- Trạng thái hover/focus/disabled phải rõ ràng.

### 9.4 Data Table

- Cột text luôn **căn trái**, cột số (giá, %, quantity) **căn phải**.[web:33]
- Header sticky; cột quan trọng sticky trái nếu có scroll ngang.[web:33]
- Cell padding 8–16px, row height 40–48px.[web:33]

> Quy ước chung: text left-align, numbers right-align hoặc decimal-align cho so sánh nhanh.[web:33]

---

## 10. Button, Filter & Pagination

### 10.1 Buttons & CTAs

- Height: 40–48px desktop, ≥44px mobile.[web:9]
- Padding ngang: 12–24px (bội 4/8).[web:31]
- Trong cùng hàng: cùng height, radius, font, align baseline/center.[web:32]
- Group: đặt cùng phía (trái hoặc phải), gap 8–16px.[web:24]
- States: normal / hover / active / disabled có màu, contrast và feedback rõ; focus state bắt buộc.[web:32]

### 10.2 Filter

- Filter bar nằm ngay trên list/table, bám grid container.[web:33]
- Control trong bar: flex row, `gap: 8–16px`, có thể wrap trên mobile.[web:32]
- Simple filter: 1–3 control; advanced filter: panel/overlay dạng form.[web:26]
- Có nút “Clear/Reset”, “Apply” (nếu không realtime); nếu realtime phải feedback nhanh.[web:33]

### 10.3 Pagination

- Đặt dưới list/table, align trái/phải/center nhưng consistent.[web:33]
- Item height 32–40px, padding 8–12px, gap 4–8px.[web:32]
- Pattern: Prev, vài page xung quanh current, Next, optional First/Last.[web:33]
- Current page nổi bật, Prev/Next disabled khi không dùng; hover/focus rõ.

---

## 11. Ảnh (Images) & Media

### 11.1 Tỷ lệ & kích thước

- Hero/banner: 16:9 hoặc 21:9.  
- Thumbnail: 4:3.  
- Avatar/icon: 1:1.[web:27]

```

.img-cover {
width: 100%;
height: 100%;
object-fit: cover;
}

```

### 11.2 Responsive

- `max-width: 100%; height: auto;` cho mọi ảnh.[web:25]
- Desktop: ảnh có thể chiếm 1–2 cột bên cạnh text; mobile: ảnh full width phía trên.[web:25]

---

## 12. Banner & Hero

### 12.1 Hero

- `min-height: 60–100vh`.[web:26]
- Nội dung (heading, subtitle, CTA) align grid (thường bên trái).[web:24]

### 12.2 Banner giữa trang

- Section đầy đủ, padding-top/bottom 48–80px, bám grid.[web:28]
- Typography vẫn theo scale chung.[web:28]

### 12.3 Overlay text trên ảnh

- Safe area 24–40px; không đặt text sát cạnh.[web:26]
- Contrast text–background phải đạt chuẩn (xem Color System).[web:39][web:41]

---

## 13. Tài liệu/PDF/Embed

### 13.1 Container & kích thước

- Frame trong container (max-width = content width, vd 1200px), center.[web:24]
- Height 60–80vh.[web:26]

### 13.2 Scroll & UX

- Tránh nested scroll nhỏ; nếu có scroll riêng, frame đủ cao để thấy scrollbar.[web:33]
- Tài liệu dài: hiển thị preview + link/tab mới để xem chi tiết.[web:26]

---

## 14. Color System (Màu sắc)

### 14.1 Nhóm màu chính

- **Primary**: màu thương hiệu, dùng cho CTA, highlights chính.[web:41]
- **Secondary**: nhấn phụ, background nhẹ, chip/tag phụ.[web:35]
- **Neutral**: thang xám (neutral-50 → neutral-900) dùng cho text, border, background, divider.[web:38]
- **Accent**: dùng ít, cho highlight đặc biệt.[web:34]

### 14.2 Màu semantic (trạng thái)

- **Success**: trạng thái thành công, completed.  
- **Warning**: cảnh báo, cần chú ý.  
- **Error**: lỗi, input sai, nguy hiểm.  
- **Info**: thông tin, nhắc nhở nhẹ.[web:38][web:36]

Mỗi màu có nhiều cấp (100–900) cho background, border, text.[web:35]

### 14.3 Color tokens & mapping

Dùng semantic tokens thay vì mã màu trực tiếp.[web:40][web:43]

Ví dụ:

- `color-bg-page`, `color-bg-surface`  
- `color-text-primary`, `color-text-muted`  
- `color-border-default`  
- `color-button-primary-bg`, `color-button-primary-text`  
- `color-state-success`, `color-state-warning`, `color-state-error`, `color-state-info`[web:36][web:43]

### 14.4 Contrast & Accessibility

- Văn bản thường: contrast ≥ 4.5:1 (WCAG AA).[web:39][web:41]
- Văn bản lớn: ≥ 3:1.[web:42]
- UI component & icon: tối thiểu 3:1 với nền.[web:42]
- Hạn chế trắng #FFF trên đen #000; ưu tiên xám đậm trên nền xám rất nhạt.[web:41]

### 14.5 Sử dụng màu nhất quán

- Button primary không dùng màu dành cho error/warning.[web:34][web:43]
- Link text: màu riêng + hover/active rõ, không dùng màu link cho text không click được.[web:41]
- Background theo layer: page → surface → elevated/highlight.[web:38]

---

## 15. Responsive Rules & Behavior

### 15.1 Media queries

```

/* Mobile-first */
@media (min-width: 768px) {
/* Tablet */
}

@media (min-width: 1024px) {
/* Laptop/Desktop */
}

```

Quy định theo breakpoint: số cột, spacing, font-size, hiển thị/ẩn chi tiết phụ.[web:25][web:32]

### 15.2 Responsive spacing

- Spacing co lại trên mobile (vd 24→16px) nhưng vẫn theo hệ 4/8pt.[web:31][web:32]
- Pattern: side-by-side → stack, 3–4 card → 1–2 card.[web:25]

---

## 16. Global Box Model & Base Styles

```

*,
*::before,
*::after {
box-sizing: border-box;
}

html {
font-size: 16px;
}

body {
margin: 0;
line-height: 1.6;
}

```

- `box-sizing: border-box` để padding + border nằm trong width/height.[web:12]
- Base font-size 16px giúp readability tốt.[web:9]

---

## 17. Layout Checklist (Không Bỏ Sót)

**Grid & Container**  
- [ ] 12-column grid + gutters + margins rõ ràng.[web:25]  
- [ ] Container max-width (vd 1200px) + center.[web:6]

**Spacing**  
- [ ] Dùng hệ 4/8pt, không dùng giá trị lẻ vô lý.[web:29][web:31]  
- [ ] Internal spacing ≤ external spacing.[web:31]

**Alignment**  
- [ ] Tất cả text/blocks align theo grid line.  
- [ ] Chọn 1 rule (baseline/center) cho nhóm component.[web:28]

**Typography**  
- [ ] H1–H3–body scale rõ, vertical rhythm ổn.[web:24][web:28]

**Scroll**  
- [ ] Section có padding-top/bottom rõ, scroll dọc mượt.  
- [ ] Scroll ngang chỉ khi cần + hint + sticky header/column.[web:26][web:33]

**Components**  
- [ ] Card, list, form, dropdown, table, tabs, filter dùng chung spacing & grid.[web:27][web:30][web:32][web:33]  
- [ ] Buttons: size, spacing, states thống nhất.[web:32]  
- [ ] Inputs/Textbox: label/helper/error rõ, height consistent.[web:26][web:32]  
- [ ] Pagination: pattern, sizing, placement rõ ràng.[web:33]  
- [ ] Radio/Checkbox/Toggle: dùng đúng trường hợp (single vs multi-select), group label rõ, state rõ.[web:32][web:41]

**Color System**  
- [ ] Đã định nghĩa primary, secondary, neutral, accent + semantic (success/warning/error/info).[web:34][web:38]  
- [ ] Dùng color tokens semantic, không hard-code màu lung tung.[web:40][web:43]  
- [ ] Contrast text–background ≥ 4.5:1 (normal text).[web:39][web:42]

**Media & Banner**  
- [ ] Ảnh theo tỷ lệ chuẩn, `max-width: 100%; object-fit: cover` khi cần.[web:27][web:26]  
- [ ] Hero/Banner align grid, min-height hợp lý, overlay text có safe area + contrast.[web:24][web:26]

**Embed/Tài liệu**  
- [ ] Frame trong container, 60–80vh, tránh nested scroll nhỏ.[web:24][web:33]  
- [ ] Có preview + link chi tiết cho tài liệu dài.[web:26]

**Responsive**  
- [ ] Breakpoints + behavior rõ cho layout, card, form, navbar, tabs, filters, pagination, selection controls.[web:25][web:32]
```

Ở mức layout+UI cơ bản, file này đã khá đầy đủ; nếu mở rộng thêm thì chuyển sang phạm vi design system nâng cao (icon, motion, tone of voice).

