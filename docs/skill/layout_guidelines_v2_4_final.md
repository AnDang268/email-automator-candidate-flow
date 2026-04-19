# Quy Tắc Thiết Kế Layout Web Chuẩn (Complete Edition v2.0)

**Design Style**: Modern Clean Minimalism (Enterprise SaaS)  
*Inspired by: Geist Design (Vercel), Shadcn/UI, Linear, Stripe*

Tài liệu style-guide tổng hợp cho layout web/app: grid, spacing, alignment, components, color system, accessibility và responsive.

---

## 0. Design Philosophy - Modern Clean Minimalism

### 🎨 Nguồn Cảm Hứng

Kiểu thiết kế này gọi là **"Modern Clean Minimalism"** hoặc **"Enterprise SaaS Style"**, lấy cảm hứng từ:

- **Shadcn/UI**: Component library với utility-first approach
- **Geist Design (Vercel)**: Clean, airy, minimal aesthetic  
- **Linear**: Thoughtful interactions và micro-animations
- **Stripe**: Professional, trustworthy, scannable
- **Notion**: Card-based, hierarchical information architecture

### 🎯 Core Principles

#### 1. Clean & Airy (Thoáng Đãng)
**Đặc điểm**:
- Nhiều whitespace (khoảng trắng) giữa elements
- Ít đường kẻ thừa, chỉ dùng borders khi thực sự cần thiết
- Borders: subtle (1px, màu nhạt #e5e7eb), KHÔNG dùng thick borders
- Shadows: soft và minimal để tạo depth thay vì borders

**Tại sao**: Giúp content "thở", giảm cognitive load, dễ scan thông tin.

#### 2. No Pure Black (Không Dùng Đen Tuyền)
**Đặc điểm**:
- ❌ Tránh `#000000` - gây căng thẳng thị giác, harsh contrast
- ✅ Dùng Neutral Gray scale: #1f2933, #111827, #374151
- Text màu đen "ấm" hơn, dịu mắt hơn

**Tại sao**: Pure black tạo contrast quá mạnh trên màn hình phát sáng, gây mỏi mắt. Xám đậm vẫn đủ contrast nhưng softer.

#### 3. Card-Based Layout (Bố Cục Dựa Trên Card)
**Đặc điểm**:
- Gom nhóm data vào Cards với border radius 8-12px
- Elevation: subtle shadow thay vì thick borders
- Hierarchy rõ ràng: card > section > page
- Mỗi card là một content unit độc lập

**Tại sao**: Dễ scan, dễ hiểu mối quan hệ giữa các nhóm thông tin, responsive tốt.

#### 4. Utility-First (Đồng Bộ Theo Utility Classes)
**Đặc điểm**:
- Component sizes đồng bộ: 40px, 48px (divisible by 8)
- 8pt grid cho ALL spacing
- Reusable patterns, không tạo custom size mỗi component
- Consistent naming và values

**Tại sao**: Giảm decision fatigue, tăng consistency, dễ maintain.

#### 5. Subtle Motion (Chuyển Động Tinh Tế)
**Đặc điểm**:
- Micro-interactions với animations smooth (150-250ms)
- Transitions cho hover, focus, state changes
- Không flashy, không over-animate

**Tại sao**: Tạo feedback tức thì, guided user attention, premium feeling.

---

## 1. Viewport, Breakpoints & Container

### 1.1 Breakpoints

| Thiết bị | Viewport | Breakpoint | Container max-width |
|----------|----------|------------|---------------------|
| Mobile   | 360–414px | 0–767px   | 100% viewport       |
| Tablet   | 768–1023px | 768px    | ~960px              |
| Laptop   | 1366x768  | 1024px    | ~1140px             |
| Desktop  | 1920x1080 | 1200px+   | 1200–1400px         |

**Quy tắc**: Mobile-first, container center với `max-width` + `margin: 0 auto`, padding 20-40px (desktop), 12-16px (mobile).

### 1.2 Touch Targets (Mobile)

**Quy tắc bắt buộc**:
- ✅ ALL interactive elements ≥ **44px** height trên mobile (iOS/Android guideline)
- ✅ Spacing giữa touch targets ≥ 8px
- ✅ Buttons, links, inputs phải đủ lớn để tap dễ dàng

```css
@media (max-width: 767px) {
  .button, .link, input, select {
    min-height: 44px;
    min-width: 44px; /* For icon buttons */
  }
}
```

---

## 2. Grid System & Baseline Grid

### 2.1 12-Column Grid

```css
.grid-12 {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 24px;
}
```

### 2.2 Spacing System - 8pt Grid

**Bội số 8**: 8, 16, 24, 32, 40, 48, 64, 80px  
Tất cả margin, padding, gap phải theo hệ này.

**Tại sao 8pt?**:
- Divisible by 2, 4 → dễ scale (half, quarter)
- Match common screen densities (1x, 1.5x, 2x)
- Align với typical font sizes (16px base)

---

## 3. Spacing Rules

### Internal ≤ External
- Padding trong component ≤ margin giữa components

### Gợi ý
- Icon + text: 8px
- Giữa dòng text trong card: 8-16px  
- Giữa cards: 16-24px
- Giữa sections: 48-80px

---

## 4. Alignment

### 4.1 Grid Alignment
- Mọi element bám cột grid
- Chọn 1 trục dọc chính (left edge) làm baseline

### 4.2 Text
- Body text: `text-align: left`
- Hero/short content: có thể center
- Tránh justify (gây rivers of whitespace)

### 4.3 Components
```css
.row {
  display: flex;
  align-items: center; /* hoặc baseline */
  justify-content: space-between;
}
```

---

## 5. Typography & Vertical Rhythm

### 5.1 Type Scale

| Element | Size | Line-height | Weight | Usage |
|---------|------|-------------|--------|-------|
| H1 | 48px | 1.2 | 600-700 | Page title |
| H2 | 32px | 1.3 | 600 | Section title |
| H3 | 24px | 1.4 | 600 | Subsection |
| H4 | 20px | 1.5 | 600 | Card title |
| Body | 16px | 1.5-1.6 | 400 | Main text |
| Small | 14px | 1.5 | 400 | Meta, labels |
| Caption | 13px | 1.4 | 400 | Captions |

### 5.2 Font Family Recommendations

**Modern SaaS Stack**:
```css
:root {
  /* Option 1: Geist (Vercel's font) */
  --font-sans: 'Geist', system-ui, sans-serif;
  
  /* Option 2: Inter (most popular) */
  --font-sans: 'Inter', system-ui, sans-serif;
  
  /* Option 3: System fonts (no loading) */
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 
               'Roboto', 'Helvetica', sans-serif;
  
  /* Monospace for code */
  --font-mono: 'Geist Mono', 'Fira Code', 'Consolas', monospace;
}
```

**Quy tắc**:
- Variable fonts (Inter, Geist) cho smooth weight transitions
- Font-feature-settings: `'liga' 1, 'calt' 1` (ligatures)
- Letter-spacing: `-0.01em` cho headings lớn (48px+)

### 5.3 Vertical Rhythm

Line-height body ~24px cho 16px font. Margin heading/paragraph là bội số line-height.

```css
body {
  font-size: 16px;
  line-height: 24px; /* 1.5 */
}

h2 {
  margin-top: 48px; /* 2x line-height */
  margin-bottom: 16px;
}

p + p {
  margin-top: 16px;
}
```

---

## 6. Scroll Behavior

### Vertical
- Section padding: 48-80px
- Hero: `min-height: 60-100vh`
- Header có thể sticky

### Horizontal
- Chỉ dùng cho table rộng, carousel
- Cần hint (arrow, gradient) + sticky columns

---

## 7. Card & Multi-column

### 7.1 Card Anatomy

**Cấu trúc chuẩn**:
```
┌─────────────────────────┐
│ [Image/Thumbnail]       │ ← Optional
├─────────────────────────┤
│ Title (H3/H4)           │ ← Required
│ Meta (date, author)     │ ← Optional
│                         │
│ Description text...     │ ← Optional
│                         │
│ [Button] [Link]         │ ← Actions (optional)
└─────────────────────────┘
```

**Styling**:
```css
.card {
  background: var(--bg-elevated);
  border-radius: var(--radius-lg); /* 12px */
  box-shadow: var(--shadow-sm);
  padding: 16-20px;
  transition: box-shadow var(--transition-base) var(--ease-out);
}

.card:hover {
  box-shadow: var(--shadow-md);
}
```

**Quy tắc**:
- Bám grid (3 cards → mỗi card span 4 columns)
- Padding: 16-20px
- Gap giữa cards: 16-24px
- Border radius: 12px (consistent)

### 7.2 Layout 2 Cột

**QUY TẮC QUAN TRỌNG**:
- Mỗi card bắt đầu từ CÙNG cột grid
- Width rõ ràng: 6/12 - 6/12
- Padding đồng nhất
- Section header canh trái cùng left edge với cards
- KHÔNG mix full-width + half-width trong 1 hàng

#### ❌ SAI - Cards không align grid

```html
<!-- KHÔNG LÀM NHƯ NÀY -->
<div class="container">
  <div class="card" style="width: 45%; margin-right: 5%">...</div>
  <div class="card" style="width: 50%">...</div>
</div>
```

**Vấn đề**: Width arbitrary (45%, 50%), không bám grid, spacing inconsistent.

#### ✅ ĐÚNG - Cards bám grid chính xác

```html
<div class="grid grid-cols-12 gap-6">
  <!-- Card 1 - chiếm 6 cột -->
  <div class="col-span-6">
    <div class="card">
      <h3>Card Title 1</h3>
      <p>Content...</p>
    </div>
  </div>
  
  <!-- Card 2 - chiếm 6 cột -->
  <div class="col-span-6">
    <div class="card">
      <h3>Card Title 2</h3>
      <p>Content...</p>
    </div>
  </div>
</div>
```

#### Visual Diagram

```
Grid: [1][2][3][4][5][6]│[7][8][9][10][11][12]
      └───────────────┘  └─────────────────┘
         Card A (6)           Card B (6)

Section Header
├─ [1-12] Full width
│
Cards Row
├─ [1-6]   Card A
└─ [7-12]  Card B
```

**Responsive**:
```css
/* Desktop: 2-4 cột */
@media (min-width: 1024px) {
  .grid-responsive { grid-template-columns: repeat(2, 1fr); }
}

/* Tablet: 2 cột */
@media (min-width: 768px) and (max-width: 1023px) {
  .grid-responsive { grid-template-columns: repeat(2, 1fr); }
}

/* Mobile: 1 cột */
@media (max-width: 767px) {
  .grid-responsive { grid-template-columns: 1fr; }
}
```

---

## 8. Dropdown, Tabs, Navigation

### 8.1 Dropdown
- Menu align với trigger (left/right edge match)
- Item height: 40-48px
- Icon-text spacing: 8px
- Max-height: 320px với scroll nếu dài

```css
.dropdown-menu {
  background: var(--bg-elevated);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  padding: 4px;
  min-width: 200px;
}

.dropdown-item {
  height: 40px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: var(--radius-sm);
}

.dropdown-item:hover {
  background: var(--bg-hover);
}
```

### 8.2 Tabs

```css
.tabs {
  display: flex;
  gap: 16px;
  border-bottom: 1px solid var(--border-subtle);
}

.tab {
  padding: 8px 16px;
  height: 40-44px;
  border-bottom: 2px solid transparent;
  transition: all var(--transition-fast) var(--ease-out);
}

.tab--active {
  border-bottom-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: 500;
}

.tab:hover:not(.tab--active) {
  color: var(--text-primary);
}
```

**Quy tắc**:
- Height: 40-44px
- Gap tabs → content: 16-24px
- States rõ ràng: default/active/hover/focus
- Focus visible bằng keyboard
- Nhiều tabs: scroll ngang (mobile) hoặc dropdown (desktop)

**Responsive**:
```html
<!-- Desktop: All tabs visible -->
<div class="tabs-scrollable">
  <button class="tab">Tab 1</button>
  <button class="tab">Tab 2</button>
  <!-- ... nhiều tabs -->
</div>

<!-- Mobile: Scrollable horizontal -->
<style>
@media (max-width: 767px) {
  .tabs-scrollable {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none; /* Firefox */
  }
  .tabs-scrollable::-webkit-scrollbar {
    display: none; /* Chrome, Safari */
  }
}
</style>
```

---

## 9. Form & Selection Controls

### 9.1 Input Fields

**Anatomy**:
```css
.form-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.form-input {
  height: 40-48px;
  padding: 8-12px 12-16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  font-size: 16px; /* Prevent zoom on iOS */
  transition: all var(--transition-fast);
}

.form-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(var(--color-primary-rgb), 0.1);
}

.form-helper {
  font-size: 13px;
  color: var(--text-muted);
}

.form-error {
  font-size: 13px;
  color: var(--color-danger);
}
```

**Quy tắc**:
- Height: 40-48px (match buttons)
- Label trên input, cách 4-8px
- Helper text dưới, cách 4-8px
- Error state: red border + error message
- Font-size ≥ 16px trên mobile (tránh auto-zoom iOS)

### 9.2 Spacing

- Label → input: 4-8px
- Giữa fields: 16-24px
- Giữa nhóm: 24-32px
- Form section padding: 24-32px

### 9.3 Selection Controls

#### **Radio Buttons** - Chọn 1

**Khi nào dùng**:
- Mutually exclusive options (chỉ chọn được 1)
- 2-5 options (nếu nhiều hơn → dropdown)
- Cần show all options cùng lúc

**Cấu trúc**:
```html
<fieldset class="radio-group">
  <legend>Select payment method</legend>
  <label class="radio-option">
    <input type="radio" name="payment" value="card">
    <span class="radio-label">Credit Card</span>
  </label>
  <label class="radio-option">
    <input type="radio" name="payment" value="bank">
    <span class="radio-label">Bank Transfer</span>
  </label>
</fieldset>
```

**Styling**:
```css
.radio-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: var(--radius-sm);
}

.radio-option:hover {
  background: var(--bg-hover);
}

input[type="radio"] {
  width: 20px;
  height: 20px;
  cursor: pointer;
}
```

#### **Checkbox** - Chọn nhiều

**Khi nào dùng**:
- Options độc lập (có thể chọn 0, 1, hoặc nhiều)
- Cần "Select all" option
- Toggle features on/off

**States đặc biệt**:
- **Indeterminate**: Khi chỉ một số sub-items được chọn
  ```javascript
  checkbox.indeterminate = true;
  ```

**Ví dụ**:
```html
<label class="checkbox-option">
  <input type="checkbox" id="select-all">
  <span>Select All</span>
</label>
<div class="checkbox-group">
  <label class="checkbox-option">
    <input type="checkbox" name="features" value="1">
    <span>Feature 1</span>
  </label>
  <label class="checkbox-option">
    <input type="checkbox" name="features" value="2">
    <span>Feature 2</span>
  </label>
</div>
```

#### **Toggle/Switch** - ON/OFF tức thì

**Khi nào dùng**:
- Binary state (bật/tắt)
- Thay đổi có hiệu ứng NGAY LẬP TỨC (không cần save button)
- Settings, preferences

**KHÔNG dùng cho**:
- Destructive actions (delete, reset)
- Actions cần confirmation
- Khi cần submit form mới apply

**Styling**:
```css
.toggle {
  width: 44px;
  height: 24px;
  border-radius: 12px;
  background: var(--color-border-strong);
  position: relative;
  transition: background var(--transition-fast);
}

.toggle-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  position: absolute;
  left: 2px;
  top: 2px;
  transition: transform var(--transition-fast);
}

.toggle--on {
  background: var(--color-primary);
}

.toggle--on .toggle-thumb {
  transform: translateX(20px);
}
```

#### **Segmented Control** - Grouped options

**Khi nào dùng**:
- 2-4 mutually exclusive options (như radio)
- Options ngắn (1-2 words)
- UI đẹp hơn radio buttons
- View switching (List/Grid, Day/Week/Month)

**Cấu trúc**:
```html
<div class="segmented-control">
  <button class="segment segment--active">List</button>
  <button class="segment">Grid</button>
</div>
```

**Styling**:
```css
.segmented-control {
  display: inline-flex;
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
  padding: 2px;
}

.segment {
  height: 32px;
  padding: 0 12px;
  border-radius: calc(var(--radius-md) - 2px);
  border: none;
  background: transparent;
  transition: all var(--transition-fast);
}

.segment--active {
  background: var(--bg-elevated);
  box-shadow: var(--shadow-sm);
}
```

### 9.4 Table

**Quy tắc**:
- Text: align left
- Numbers: align right
- Dates: align left (or right if sorting)
- Header sticky khi scroll
- Cell padding: 8-16px
- Row height: 40-48px
- Hover row: subtle background change

```css
.table {
  width: 100%;
  border-collapse: collapse;
}

.table thead {
  position: sticky;
  top: 0;
  background: var(--bg-elevated);
  box-shadow: 0 1px 0 var(--border-subtle);
  z-index: 10;
}

.table th {
  text-align: left;
  padding: 12px 16px;
  font-weight: 600;
  font-size: 14px;
  color: var(--text-muted);
}

.table td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
}

.table tbody tr:hover {
  background: var(--bg-hover);
}

/* Numbers align right */
.table td.numeric {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
```

---

## 10. Button, Filter & Pagination

### 10.1 Buttons

**Hierarchy**:
```css
/* Primary - Main action */
.button-primary {
  background: var(--color-primary);
  color: white;
  border: none;
}

/* Secondary - Secondary actions */
.button-secondary {
  background: transparent;
  color: var(--text-primary);
  border: 1px solid var(--border-strong);
}

/* Ghost - Tertiary actions */
.button-ghost {
  background: transparent;
  color: var(--text-primary);
  border: none;
}

/* Danger - Destructive actions */
.button-danger {
  background: var(--color-danger);
  color: white;
  border: none;
}
```

**Sizes**:
```css
.button {
  /* Base */
  height: 40px;
  padding: 0 16px;
  border-radius: var(--radius-md);
  font-weight: 500;
  transition: all var(--transition-fast);
}

.button--sm {
  height: 32px;
  padding: 0 12px;
  font-size: 14px;
}

.button--lg {
  height: 48px;
  padding: 0 24px;
  font-size: 16px;
}
```

**States (BẮT BUỘC)**:
```css
.button:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.button:active:not(:disabled) {
  transform: translateY(0);
}

.button:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
}

.button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

**Quy tắc**:
- Cùng hàng: cùng height, align baseline
- Gap giữa buttons: 8-16px
- Icon + text: gap 8px
- Loading state: spinner + disable interaction

### 10.2 Filter Bar

> ⚠️ **Quy tắc bắt buộc**: Mọi Search box trong filter bar **PHẢI có dropdown suggest** (autocomplete/combobox). Không dùng `<input type="search">` thuần — xem **Section 34** (Global Search = SearchDropdown). `<select>` native chỉ dùng khi < 5 options cố định, không có dữ liệu từ DB.

**Cấu trúc**:
```html
<div class="filter-bar">
  <div class="filter-group">
    <!-- ❌ KHÔNG dùng: <input type="search" placeholder="Search..."> -->
    <!-- ✅ DÙNG: SearchSelect combobox với dropdown suggest -->
    <div class="search-select search-select--search-mode"
         id="filter-main-search"
         data-placeholder="Tìm mã, tên...">
      <!-- Render bởi SearchSelect engine (Section 25/34) -->
    </div>

    <!-- Filter dropdowns — dùng SearchSelect, không dùng <select> native -->
    <div class="search-select" id="filter-category"><!-- xem Section 25 --></div>

    <button class="filter-button">
      <icon>SlidersHorizontal</icon>
      Bộ lọc
    </button>
  </div>
  <div class="filter-actions">
    <button class="button-secondary">Xóa</button>
    <button class="button-primary">Áp dụng</button>
  </div>
</div>
```

**Placement**:
- Nằm trên list/table
- Sticky khi scroll (optional)
- Gap controls: 8-16px
- Có "Xóa" và "Áp dụng" buttons (nếu filter không auto-apply)

### 10.3 Pagination

**Pattern**:
```html
<nav class="pagination">
  <button class="pagination-button" disabled>
    <icon>ChevronLeft</icon>
    Previous
  </button>
  
  <div class="pagination-pages">
    <button class="pagination-page pagination-page--active">1</button>
    <button class="pagination-page">2</button>
    <button class="pagination-page">3</button>
    <span class="pagination-ellipsis">...</span>
    <button class="pagination-page">10</button>
  </div>
  
  <button class="pagination-button">
    Next
    <icon>ChevronRight</icon>
  </button>
</nav>
```

**Styling**:
```css
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0;
}

.pagination-page {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  border: none;
  background: transparent;
}

.pagination-page--active {
  background: var(--color-primary);
  color: white;
}
```

**Quy tắc**:
- Dưới list/table
- Item height: 32-40px
- Gap: 4-8px
- Show: First | 1 2 3 ... Last | Next
- Mobile: Simple Prev/Next only

---

## 11. Images & Media

### 11.1 Aspect Ratios

| Type | Ratio | Use Case |
|------|-------|----------|
| Hero | 16:9 | Header images, banners |
| Ultra-wide | 21:9 | Cinematic banners |
| Thumbnail | 4:3 | Product cards, media cards |
| Square | 1:1 | Avatars, icons, Instagram-style |
| Portrait | 3:4 | Mobile hero, vertical cards |

### 11.2 Responsive Images

```css
img {
  max-width: 100%;
  height: auto;
  display: block;
}

.image-container {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--radius-lg);
}

.image-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
```

### 11.3 Loading & Performance

```html
<!-- Lazy loading -->
<img src="image.jpg" loading="lazy" alt="Description">

<!-- Responsive srcset -->
<img 
  src="image-800.jpg"
  srcset="image-400.jpg 400w,
          image-800.jpg 800w,
          image-1200.jpg 1200w"
  sizes="(max-width: 768px) 100vw,
         (max-width: 1200px) 50vw,
         33vw"
  alt="Description">
```

---

## 12. Banner & Hero

### 12.1 Hero Section

**Anatomy**:
```html
<section class="hero">
  <div class="hero-content">
    <h1>Main Headline</h1>
    <p>Supporting text or value proposition</p>
    <div class="hero-actions">
      <button class="button-primary">Get Started</button>
      <button class="button-secondary">Learn More</button>
    </div>
  </div>
  <div class="hero-visual">
    <img src="hero-image.jpg" alt="">
  </div>
</section>
```

**Styling**:
```css
.hero {
  min-height: 60vh; /* or 80vh, 100vh */
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 48px;
  padding: 48px 0;
}

.hero-content {
  max-width: 600px;
}

.hero h1 {
  font-size: 48px;
  line-height: 1.2;
  margin-bottom: 16px;
}

.hero-actions {
  display: flex;
  gap: 16px;
  margin-top: 32px;
}

@media (max-width: 768px) {
  .hero {
    grid-template-columns: 1fr;
    min-height: auto;
  }
}
```

### 12.2 Banner

**Types**:
- Announcement banner (top of page, dismissable)
- Marketing banner (between sections)
- Alert banner (contextual, colored)

```css
.banner {
  width: 100%;
  padding: 48-80px 0;
  background: var(--bg-subtle);
  text-align: center;
}

.banner--full-bleed {
  padding: 80px 0;
  background: linear-gradient(to right, #667eea, #764ba2);
  color: white;
}
```

### 12.3 Overlay Text on Images

**Quy tắc**:
- Safe area: 24-40px từ cạnh
- Contrast đạt chuẩn WCAG (≥ 4.5:1)
- Dùng gradient overlay hoặc scrim

```css
.hero-image-overlay {
  position: relative;
}

.hero-image-overlay::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0) 0%,
    rgba(0, 0, 0, 0.6) 100%
  );
}

.hero-image-overlay .content {
  position: relative;
  z-index: 1;
  padding: 40px;
  color: white;
}
```

---

## 13. Modal & Dialog

### 13.1 Kích thước

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: var(--bg-elevated);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  width: 90vw;
  max-width: 600px; /* Small modal */
  max-width: 900px; /* Large modal */
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}
```

### 13.2 Cấu trúc 3 phần

#### ✅ QUY TẮC QUAN TRỌNG - CHỈ MỘT NÚT X

```html
<div class="modal">
  <!-- Header: CHỈ 1 nút X duy nhất ở đây -->
  <div class="modal-header">
    <div class="modal-title-group">
      <icon>AlertCircle</icon>
      <h2>Confirm Action</h2>
    </div>
    <!-- ✅ NÚT X CHỈ Ở HEADER -->
    <button class="modal-close" aria-label="Close">
      <icon>X</icon>
    </button>
  </div>
  
  <!-- Body: Scrollable content -->
  <div class="modal-body">
    <p>Are you sure you want to continue?</p>
    <!-- Content có thể dài và scroll -->
  </div>
  
  <!-- Footer: Actions -->
  <div class="modal-footer">
    <button class="button-secondary">Hủy</button>
    <button class="button-primary">Lưu</button>
  </div>
</div>
```

**❌ KHÔNG BAO GIỜ**:
- ❌ Có 2 nút X (header + overlay)
- ❌ Chỉ có nút X trên overlay mà không có ở header
- ❌ Modal không có cách đóng rõ ràng

**✅ ĐÚNG**:
- ✅ CHỈ 1 nút X ở header
- ✅ Footer bắt buộc khi có form: [Hủy] [Lưu]
- ✅ ESC key đóng modal
- ✅ Click outside có confirm nếu có unsaved changes

**Styling**:
```css
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-subtle);
}

.modal-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.modal-close {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.modal-close:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid var(--border-subtle);
}
```

### 13.3 Behavior

**Keyboard & Focus**:
```javascript
// Focus vào title/first input khi mở
modal.addEventListener('open', () => {
  const firstFocusable = modal.querySelector('input, button');
  firstFocusable?.focus();
});

// ESC để đóng
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalOpen) {
    closeModal();
  }
});

// Tab trap trong modal
modal.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    trapFocus(e);
  }
});

// Trả focus về trigger khi đóng
function closeModal() {
  modal.close();
  triggerButton.focus();
}
```

**Body Scroll Lock**:
```javascript
function openModal() {
  document.body.style.overflow = 'hidden';
  modal.showModal();
}

function closeModal() {
  document.body.style.overflow = '';
  modal.close();
}
```

### 13.4 Alignment & Spacing

**Quy tắc nội dung**:
- Heading + ít nhất 1-2 fields nên visible trong viewport đầu
- Tránh khoảng trắng lớn khi content ít
- Nếu form dài, cho phép scroll body, footer sticky

```css
/* Modal với form dài */
.modal-body--scrollable {
  max-height: 60vh;
  overflow-y: auto;
}

.modal-footer {
  position: sticky;
  bottom: 0;
  background: var(--bg-elevated);
  border-top: 1px solid var(--border-subtle);
}
```

---

## 14. Document/PDF/Embed

**Quy tắc**:
- Container max-width = content width (không full viewport)
- Height: 60-80vh
- Tránh nested scroll (page scroll + iframe scroll)
- Preview + link mở cho document dài

```html
<div class="document-viewer">
  <div class="document-controls">
    <button>Download</button>
    <button>Print</button>
    <button>Fullscreen</button>
  </div>
  <iframe 
    src="document.pdf" 
    width="100%" 
    height="600px"
    style="border: 1px solid var(--border-subtle); border-radius: var(--radius-lg)">
  </iframe>
</div>
```

---

## 15. Loading States

### 15.1 Spinner

```css
.spinner {
  width: 24px;
  height: 24px;
  border: 3px solid rgba(0, 0, 0, 0.1);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Sizes */
.spinner--sm { width: 16px; height: 16px; border-width: 2px; }
.spinner--md { width: 24px; height: 24px; border-width: 3px; }
.spinner--lg { width: 40px; height: 40px; border-width: 4px; }
```

**Usage**:
- Small (16px): Inline trong button
- Medium (24px): Card loading
- Large (40-48px): Page loading

### 15.2 Skeleton Screen

**Quy tắc**:
- Shape giống component thật
- Neutral color gradient (#e5e7eb → #f3f4f6)
- Shimmer animation 1.5-2s
- Số lượng = số items dự kiến

```css
.skeleton {
  background: linear-gradient(
    90deg,
    #e5e7eb 0%,
    #f3f4f6 50%,
    #e5e7eb 100%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-md);
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton-text {
  height: 16px;
  margin: 8px 0;
}

.skeleton-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
}

.skeleton-card {
  height: 200px;
}
```

### 15.3 Progress Bar

**Linear Progress** (top of page):
```css
.progress-linear {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--color-primary);
  transform-origin: left;
  animation: progress-indeterminate 2s infinite;
  z-index: 9999;
}

@keyframes progress-indeterminate {
  0% { transform: scaleX(0) translateX(0); }
  50% { transform: scaleX(0.3) translateX(100%); }
  100% { transform: scaleX(0) translateX(200%); }
}
```

**Circular Progress** (center of modal):
```css
.progress-circular {
  width: 48px;
  height: 48px;
  border: 4px solid rgba(0, 0, 0, 0.1);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
```

**Determinate Progress** (với phần trăm):
```html
<div class="progress-bar">
  <div class="progress-fill" style="width: 60%"></div>
  <span class="progress-label">60%</span>
</div>
```

---

## 16. Toast, Notification & Alert

### 16.1 Toast

**Position & Styling**:
```css
.toast {
  position: fixed;
  top: 16px;
  right: 16px;
  min-width: 320px;
  max-width: 480px;
  padding: 12px 16px;
  background: var(--bg-elevated);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  z-index: 10000;
  display: flex;
  align-items: center;
  gap: 12px;
  animation: toast-enter 250ms var(--ease-out);
}

@keyframes toast-enter {
  from {
    opacity: 0;
    transform: translateY(-16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Types */
.toast--success { border-left: 4px solid var(--color-success); }
.toast--error { border-left: 4px solid var(--color-danger); }
.toast--warning { border-left: 4px solid var(--color-warning); }
.toast--info { border-left: 4px solid var(--color-primary); }
```

**Auto-dismiss Times**:
- Success: 3-4s
- Info/Warning: 5-7s
- Error: manual hoặc ~10s (để user đọc kỹ)

**Mobile Responsive**:
```css
@media (max-width: 767px) {
  .toast {
    top: auto;
    bottom: 16px;
    left: 16px;
    right: 16px;
    max-width: none;
  }
}
```

### 16.2 Alert Banner

**In-page contextual alerts**:
```css
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  border-left: 4px solid;
  display: flex;
  align-items: start;
  gap: 12px;
}

.alert--info {
  background: rgba(59, 130, 246, 0.1);
  border-color: var(--color-primary);
  color: #1e40af;
}

.alert--success {
  background: rgba(34, 197, 94, 0.1);
  border-color: var(--color-success);
  color: #166534;
}

.alert--warning {
  background: rgba(249, 171, 0, 0.1);
  border-color: var(--color-warning);
  color: #92400e;
}

.alert--error {
  background: rgba(239, 68, 68, 0.1);
  border-color: var(--color-danger);
  color: #991b1b;
}
```

### 16.3 Notification Panel

**Dropdown notification center**:
```css
.notification-panel {
  width: 360px;
  max-height: 480px;
  background: var(--bg-elevated);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.notification-header {
  padding: 16px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notification-list {
  max-height: 400px;
  overflow-y: auto;
}

.notification-item {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  gap: 12px;
  cursor: pointer;
}

.notification-item:hover {
  background: var(--bg-hover);
}

.notification-item--unread {
  background: rgba(59, 130, 246, 0.05);
}

.notification-item--unread::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary);
  flex-shrink: 0;
  margin-top: 8px;
}
```

**Badge Count**:
```css
.notification-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  background: var(--color-danger);
  color: white;
  font-size: 11px;
  font-weight: 600;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

---

## 17. Empty & Error States

### 17.1 Empty State

**Anatomy**:
```html
<div class="empty-state">
  <div class="empty-icon">
    <icon>Inbox</icon>
  </div>
  <h3>No messages yet</h3>
  <p>When someone sends you a message, it will appear here.</p>
  <button class="button-primary">Compose Message</button>
</div>
```

**Styling**:
```css
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 64px 24px;
  max-width: 400px;
  margin: 0 auto;
}

.empty-icon {
  width: 80px;
  height: 80px;
  margin-bottom: 24px;
  color: var(--text-muted);
  opacity: 0.5;
}

.empty-state h3 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--text-primary);
}

.empty-state p {
  color: var(--text-muted);
  margin-bottom: 24px;
}
```

**Spacing**:
```
Icon (64-120px)
↓ 16-24px
Heading
↓ 8px
Description
↓ 24px
CTA Button
```

### 17.2 Error State

**Types**:
1. **API Failed**: Retry button
2. **Network Error**: Offline indicator
3. **403 Forbidden**: Contact admin CTA
4. **404 Not Found**: Go home link
5. **500 Server Error**: Status page link

```html
<div class="error-state">
  <div class="error-icon">
    <icon>AlertTriangle</icon>
  </div>
  <h2>Something went wrong</h2>
  <p>We couldn't load this page. Please try again.</p>
  <div class="error-code">Error Code: 500</div>
  <div class="error-actions">
    <button class="button-primary" onclick="location.reload()">
      Try Again
    </button>
    <button class="button-secondary" onclick="history.back()">
      Go Back
    </button>
  </div>
</div>
```

**Styling**:
```css
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 80px 24px;
  max-width: 500px;
  margin: 0 auto;
}

.error-icon {
  width: 64px;
  height: 64px;
  color: var(--color-danger);
  margin-bottom: 24px;
}

.error-code {
  font-size: 13px;
  color: var(--text-muted);
  font-family: var(--font-mono);
  margin: 16px 0 24px;
}

.error-actions {
  display: flex;
  gap: 12px;
}
```

---

## 18. Navigation Patterns

### 18.1 Breadcrumb

```html
<nav class="breadcrumb" aria-label="Breadcrumb">
  <a href="/">Home</a>
  <span class="breadcrumb-separator">/</span>
  <a href="/products">Products</a>
  <span class="breadcrumb-separator">/</span>
  <span class="breadcrumb-current">Product Name</span>
</nav>
```

**Styling**:
```css
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  padding: 12px 0;
}

.breadcrumb a {
  color: var(--text-muted);
  text-decoration: none;
}

.breadcrumb a:hover {
  color: var(--text-primary);
  text-decoration: underline;
}

.breadcrumb-separator {
  color: var(--text-disabled);
}

.breadcrumb-current {
  color: var(--text-primary);
  font-weight: 500;
}
```

**Mobile Pattern**:
```html
<!-- Show: First + ... + Current -->
<nav class="breadcrumb">
  <a href="/">Home</a>
  <span>/</span>
  <span>...</span>
  <span>/</span>
  <span class="breadcrumb-current">Current Page</span>
</nav>
```

### 18.2 Sidebar Navigation

**Desktop**:
```css
.sidebar {
  width: 280px;
  height: 100vh;
  position: fixed;
  left: 0;
  top: 0;
  background: var(--bg-elevated);
  border-right: 1px solid var(--border-subtle);
  overflow-y: auto;
  padding: 16px;
}

.sidebar--collapsed {
  width: 64px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 40px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  text-decoration: none;
  transition: all var(--transition-fast);
}

.sidebar-item:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.sidebar-item--active {
  background: var(--color-primary);
  color: white;
  font-weight: 500;
}

.sidebar-item--active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--color-primary);
}
```

**Mobile Drawer**:
```css
@media (max-width: 768px) {
  .sidebar {
    transform: translateX(-100%);
    transition: transform var(--transition-slow);
    z-index: 1000;
  }
  
  .sidebar--open {
    transform: translateX(0);
  }
  
  .sidebar-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 999;
  }
}
```

### 18.3 Drawer

```css
.drawer {
  position: fixed;
  top: 0;
  right: 0; /* or left: 0 */
  width: 300px;
  max-width: 85vw;
  height: 100vh;
  background: var(--bg-elevated);
  box-shadow: var(--shadow-xl);
  transform: translateX(100%);
  transition: transform var(--transition-slow) var(--ease-out);
  z-index: 1000;
  overflow-y: auto;
}

.drawer--open {
  transform: translateX(0);
}

.drawer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity var(--transition-slow);
  z-index: 999;
  pointer-events: none;
}

.drawer-overlay--visible {
  opacity: 1;
  pointer-events: auto;
}
```

**Behavior**:
- Animation: 250-350ms
- Lock body scroll khi open
- Click overlay để đóng
- ESC key để đóng

### 18.4 Accordion & Collapsible

**Accordion** (chỉ 1 panel mở):
```html
<div class="accordion">
  <div class="accordion-item">
    <button class="accordion-header" aria-expanded="true">
      <span>Section 1</span>
      <icon class="accordion-icon">ChevronDown</icon>
    </button>
    <div class="accordion-content">
      <p>Content for section 1...</p>
    </div>
  </div>
  <!-- More items -->
</div>
```

**Collapsible** (nhiều panels mở):
```html
<div class="collapsible-group">
  <div class="collapsible-item">
    <button class="collapsible-header">
      <icon>ChevronRight</icon>
      <span>Item 1</span>
    </button>
    <div class="collapsible-content">
      <p>Content...</p>
    </div>
  </div>
</div>
```

**Styling**:
```css
.accordion-header {
  width: 100%;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background var(--transition-fast);
}

.accordion-header:hover {
  background: var(--bg-hover);
}

.accordion-icon {
  transition: transform var(--transition-fast);
}

.accordion-header[aria-expanded="true"] .accordion-icon {
  transform: rotate(180deg);
}

.accordion-content {
  max-height: 0;
  overflow: hidden;
  transition: max-height var(--transition-slow) var(--ease-out);
}

.accordion-content--open {
  max-height: 1000px; /* Arbitrary large value */
  padding: 16px;
}
```

---

## 19. Contextual Help

### 19.1 Tooltip

**Anatomy**:
```html
<div class="tooltip-wrapper">
  <button>Hover me</button>
  <div class="tooltip" role="tooltip">
    Helpful information here
    <div class="tooltip-arrow"></div>
  </div>
</div>
```

**Styling**:
```css
.tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 12px;
  background: var(--color-text-primary);
  color: white;
  font-size: 13px;
  border-radius: var(--radius-sm);
  max-width: 280px;
  white-space: normal;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--transition-fast);
  z-index: 100;
}

.tooltip-wrapper:hover .tooltip {
  opacity: 1;
  transition-delay: 500ms; /* Delay before showing */
}

.tooltip-arrow {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 6px solid var(--color-text-primary);
}
```

**Auto-flip** (khi gần viewport edge):
```javascript
function positionTooltip(tooltip, trigger) {
  const rect = trigger.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  
  // Check if overflows right
  if (rect.left + tooltipRect.width > window.innerWidth) {
    tooltip.style.left = 'auto';
    tooltip.style.right = '0';
  }
  
  // Check if overflows top
  if (rect.top - tooltipRect.height < 0) {
    tooltip.style.bottom = 'auto';
    tooltip.style.top = 'calc(100% + 8px)';
  }
}
```

### 19.2 Popover

**Larger, richer content than tooltip**:
```html
<div class="popover-wrapper">
  <button class="popover-trigger">More Info</button>
  <div class="popover" role="dialog">
    <div class="popover-header">
      <h4>Additional Information</h4>
      <button class="popover-close" aria-label="Close">×</button>
    </div>
    <div class="popover-content">
      <p>Rich content with lists, links, etc.</p>
      <ul>
        <li>Item 1</li>
        <li>Item 2</li>
      </ul>
      <a href="#">Learn more</a>
    </div>
  </div>
</div>
```

**Styling**:
```css
.popover {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 320px;
  background: var(--bg-elevated);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--border-subtle);
  opacity: 0;
  transform: translateY(-8px);
  pointer-events: none;
  transition: all var(--transition-base) var(--ease-out);
  z-index: 100;
}

.popover--open {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.popover-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
}

.popover-content {
  padding: 16px;
}
```

**Behavior**:
- Click trigger để mở/đóng
- ESC + click outside để đóng
- Tab trap, return focus khi đóng

---

## 20. Color System & Accessibility

### 20.1 Color Palette

```css
:root {
  /* Semantic Colors */
  --color-primary: #1a73e8;
  --color-primary-hover: #185abc;
  --color-primary-rgb: 26, 115, 232; /* For rgba() */
  
  --color-accent: #ff6d00;
  --color-success: #34a853;
  --color-warning: #f9ab00;
  --color-danger: #ea4335;
  
  /* Neutral Scale - NO PURE BLACK */
  --color-text-heading: #111827;    /* Headers, most prominent text */
  --color-text-main: #1f2933;       /* Body text */
  --color-text-muted: #6b7280;      /* Secondary text, labels */
  --color-text-disabled: #9ca3af;   /* Disabled text */
  
  --color-border-subtle: #e5e7eb;   /* Dividers, soft borders */
  --color-border-strong: #cbd5e1;   /* Inputs, strong borders */
  
  --color-bg: #ffffff;              /* Page background */
  --color-bg-subtle: #f9fafb;       /* Alternate sections */
  --color-bg-elevated: #ffffff;     /* Cards, modals */
  --color-bg-hover: #f3f4f6;        /* Hover states */
  
  /* Focus Ring */
  --focus-ring-color: #2563eb;
  --focus-ring-width: 2px;
  --focus-ring-offset: 2px;
}
```

### 20.2 Quy Tắc CHỐNG "ĐEN THUI"

#### ❌ **KHÔNG BAO GIỜ dùng `#000000`**

**Tại sao?**
- Pure black (#000000) tạo contrast quá harsh trên màn hình phát sáng
- Gây căng thẳng thị giác, mỏi mắt khi đọc lâu
- Không natural - trong thực tế không có vật gì "đen tuyền"

#### ✅ **Thay vào đó**:

| Use Case | Color Variable | Hex | When |
|----------|---------------|-----|------|
| Page titles, H1 | `--color-text-heading` | #111827 | Prominent headlines |
| Body text | `--color-text-main` | #1f2933 | Paragraphs, content |
| Labels, meta | `--color-text-muted` | #6b7280 | Secondary info |
| Placeholders | `--color-text-disabled` | #9ca3af | Inactive elements |

#### ✅ **Section numbers/icons**: 

**KHÔNG dùng đen** - Thay vào đó:
- Dùng `--color-primary` (primary action color)
- Hoặc màu xám trung tính `--color-text-muted`

```css
/* ❌ SAI */
.section-number {
  color: #000000; /* Hard, stark */
}

/* ✅ ĐÚNG */
.section-number {
  color: var(--color-primary); /* Branded, soft */
}
```

#### ✅ **Background sections**:

Dùng `--color-bg-subtle` để phân biệt sections:
```css
/* ❌ SAI - Text đen đặc trên nền trắng phẳng */
section {
  background: #ffffff;
  color: #000000;
}

/* ✅ ĐÚNG - Alternating subtle backgrounds */
section:nth-child(even) {
  background: var(--color-bg-subtle); /* #f9fafb */
}

section {
  color: var(--color-text-main); /* #1f2933 */
}
```

### 20.3 Text Roles

| Role | Color | Weight | Size | Usage |
|------|-------|--------|------|-------|
| Page Title | `--color-text-heading` | 600-700 | 24-32px | H1, main page header |
| Section Title | `--color-text-heading` | 600 | 18-20px | H2, section dividers |
| Body Text | `--color-text-main` | 400 | 16px | Paragraphs, content |
| Label/Meta | `--color-text-muted` | 400 | 13-14px | Form labels, timestamps |
| Disabled | `--color-text-disabled` | 400 | inherit | Inactive elements |

### 20.4 Focus & States

```css
/* Universal Focus Style */
:where(button, a, input, select, textarea):focus-visible {
  outline: var(--focus-ring-width) solid var(--focus-ring-color);
  outline-offset: var(--focus-ring-offset);
}

/* Remove default browser focus */
:where(button, a, input, select, textarea):focus {
  outline: none;
}
```

**Bắt buộc mọi interactive element có**:
- Default state
- Hover state  
- Active state
- Disabled state
- **Focus state** (bắt buộc cho a11y)

### 20.5 Contrast Requirements

**WCAG 2.1 Level AA**:
- Normal text (<18px): ≥ **4.5:1** contrast ratio
- Large text (≥18px or ≥14px bold): ≥ **3:1**
- UI components & graphics: ≥ **3:1**

**Công cụ kiểm tra**:
- WebAIM Contrast Checker (https://webaim.org/resources/contrastchecker/)
- Chrome DevTools Accessibility Panel
- Stark Plugin (Figma/Sketch)

**Example kiểm tra**:
```css
/* Check: Text #1f2933 on background #ffffff */
/* Ratio: 16.1:1 ✅ PASS (> 4.5:1) */

/* Check: Text #6b7280 on background #f9fafb */
/* Ratio: 4.8:1 ✅ PASS (> 4.5:1) */

/* Check: Text #9ca3af on background #ffffff */
/* Ratio: 3.1:1 ❌ FAIL for normal text */
/* → Only use for disabled/placeholder */
```

### 20.6 States Differentiation

Mỗi state phải có **sự khác biệt RÕ RÀNG**:
- Thay đổi màu + weight
- Hoặc màu + underline
- Hoặc background + border
- **KHÔNG** chỉ thay đổi độ sáng rất nhẹ

```css
/* ❌ SAI - Khác biệt không rõ */
.link { color: #666; }
.link:hover { color: #555; } /* Chỉ đậm 1 chút */

/* ✅ ĐÚNG - Khác biệt rõ ràng */
.link { 
  color: var(--text-muted);
  text-decoration: none;
}
.link:hover { 
  color: var(--color-primary);
  text-decoration: underline;
}
```

### 20.7 Shadows & Elevation

Sử dụng shadows để tạo depth thay vì borders dày.

#### Elevation Scale

```css
:root {
  /* NO shadow */
  --shadow-none: none;
  
  /* Subtle - For cards, resting state */
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  
  /* Default - For dropdowns, hover states */
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1),
              0 2px 4px -1px rgba(0, 0, 0, 0.06);
  
  /* Elevated - For modals, popovers */
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
              0 4px 6px -2px rgba(0, 0, 0, 0.05);
  
  /* Strong - For sticky elements, dropdowns */
  --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1),
              0 10px 10px -5px rgba(0, 0, 0, 0.04);
}
```

#### Usage Guidelines

| Component | Shadow | When |
|-----------|--------|------|
| Card (default) | `--shadow-sm` | Resting state |
| Card (hover) | `--shadow-md` | Interactive cards |
| Button (hover) | `--shadow-sm` | Lift effect |
| Dropdown | `--shadow-md` | When open |
| Modal | `--shadow-lg` | Overlay trên page |
| Popover | `--shadow-lg` | Floating content |
| Sticky Header | `--shadow-xl` | When scrolled |
| Flat elements | `--shadow-none` | Buttons, inline text |

#### Quy Tắc

- ❌ KHÔNG dùng `box-shadow: 0 0 10px black` (hard shadows)
- ✅ Dùng subtle, soft shadows với low opacity (0.05-0.1)
- ✅ Multiple layered shadows cho realistic depth
- ✅ Transitions: `transition: box-shadow 150ms ease`

```css
/* Example: Card with hover */
.card {
  box-shadow: var(--shadow-sm);
  transition: box-shadow var(--transition-base) var(--ease-out);
}

.card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}
```

### 20.8 Border Radius Scale

Card-based design cần consistent border radius.

```css
:root {
  --radius-sm: 4px;   /* Badges, tags, small elements */
  --radius-md: 8px;   /* Buttons, inputs, controls */
  --radius-lg: 12px;  /* Cards, panels */
  --radius-xl: 16px;  /* Modals, large containers */
  --radius-full: 9999px; /* Pills, avatars, circular */
}
```

#### Usage

| Component | Radius | Value |
|-----------|--------|-------|
| Badge | `--radius-sm` | 4px |
| Button | `--radius-md` | 8px |
| Input | `--radius-md` | 8px |
| Card | `--radius-lg` | 12px |
| Modal | `--radius-xl` | 16px |
| Avatar | `--radius-full` | 9999px |
| Pill button | `--radius-full` | 9999px |

#### Quy Tắc

- Consistent trong toàn app
- KHÔNG mix 4px với 16px trong cùng 1 component group
- Nested elements: inner radius = outer radius - padding

```css
/* ✅ ĐÚNG - Nested radius calculation */
.card {
  border-radius: var(--radius-lg); /* 12px */
  padding: 16px;
}

.card-image {
  border-radius: calc(var(--radius-lg) - 4px); /* 8px */
}
```

### 20.9 Dark Mode Support

```css
:root {
  /* Light mode (default) */
  --bg-primary: #ffffff;
  --bg-secondary: #f9fafb;
  --bg-elevated: #ffffff;
  --text-primary: #1f2933;
  --text-secondary: #6b7280;
  --border-color: #e5e7eb;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-primary: #111827;
    --bg-secondary: #1f2937;
    --bg-elevated: #1f2937;
    --text-primary: #f9fafb;
    --text-secondary: #9ca3af;
    --border-color: #374151;
    
    /* Adjust shadows for dark mode */
    --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.3);
    --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.4);
    --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.5);
  }
}
```

#### Quy Tắc Dark Mode

1. **KHÔNG dùng pure white (#fff) trong dark mode** → Dùng #f9fafb
2. **KHÔNG dùng pure black (#000) trong dark mode** → Dùng #111827
3. Contrast vẫn phải đạt WCAG AA (≥ 4.5:1)
4. Shadows: subtle với increased opacity, không dùng black shadows
5. Images/logos: có thể cần invert hoặc alternative version

---

## 21. Micro-interactions & Animations

Modern Clean Minimalism sử dụng subtle animations để tăng trải nghiệm.

### 21.1 Transition Speeds

```css
:root {
  --transition-fast: 150ms;    /* Color changes, hover states */
  --transition-base: 250ms;    /* Dropdowns, tooltips */
  --transition-slow: 350ms;    /* Modals, drawers */
  --transition-slower: 500ms;  /* Page transitions, major shifts */
}
```

| Speed | Duration | Use Case |
|-------|----------|----------|
| Fast | 150ms | Hover states, color changes, focus |
| Base | 250ms | Dropdowns, tooltips, popovers |
| Slow | 350ms | Modals, drawers, accordions |
| Slower | 500ms | Page transitions, major layout shifts |

### 21.2 Easing Functions

```css
:root {
  /* Standard easing curves */
  --ease-out: cubic-bezier(0, 0, 0.2, 1);        /* Decelerating */
  --ease-in: cubic-bezier(0.4, 0, 1, 1);         /* Accelerating */
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);   /* Symmetric */
  
  /* Custom easing for specific effects */
  --ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
}
```

**When to use**:
- **ease-out**: Enter animations (fade in, slide in) - bắt đầu nhanh, kết thúc chậm
- **ease-in**: Exit animations (fade out) - bắt đầu chậm, kết thúc nhanh
- **ease-in-out**: State changes, transforms - smooth cả 2 đầu

### 21.3 Common Patterns

#### Button Hover
```css
.button {
  transition: all var(--transition-fast) var(--ease-out);
}

.button:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.button:active:not(:disabled) {
  transform: translateY(0);
  transition-duration: 50ms; /* Faster on click */
}
```

#### Card Hover
```css
.card {
  transition: box-shadow var(--transition-base) var(--ease-out);
}

.card:hover {
  box-shadow: var(--shadow-md);
}

/* Optional: Subtle lift */
.card--interactive {
  transition: all var(--transition-base) var(--ease-out);
}

.card--interactive:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}
```

#### Modal Enter/Exit
```css
/* Modal backdrop */
.modal-overlay {
  animation: fade-in var(--transition-slow) var(--ease-out);
}

@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* Modal content */
.modal {
  animation: modal-enter var(--transition-slow) var(--ease-out);
}

@keyframes modal-enter {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(10px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* Exit animation */
.modal--exiting {
  animation: modal-exit var(--transition-base) var(--ease-in);
}

@keyframes modal-exit {
  from {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
  to {
    opacity: 0;
    transform: scale(0.95) translateY(10px);
  }
}
```

#### Skeleton Shimmer
```css
.skeleton {
  background: linear-gradient(
    90deg,
    #e5e7eb 0%,
    #f3f4f6 50%,
    #e5e7eb 100%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
```

#### Slide Down/Up (Accordion)
```css
.accordion-content {
  max-height: 0;
  overflow: hidden;
  transition: max-height var(--transition-slow) var(--ease-out);
}

.accordion-content--open {
  max-height: 1000px; /* Large arbitrary value */
}
```

### 21.4 Performance Rules

**✅ CHỈ animate**:
- `transform` (translateX/Y/Z, scale, rotate)
- `opacity`

**❌ TRÁNH animate**:
- `width`, `height` (causes reflow)
- `margin`, `padding` (causes reflow)
- `top`, `left`, `right`, `bottom` (causes repaint)

**✅ Optimize với `will-change`**:
```css
.element-with-complex-animation {
  will-change: transform, opacity;
}

/* Remove after animation */
.element-with-complex-animation:not(.animating) {
  will-change: auto;
}
```

**❌ KHÔNG overuse animations**:
- Subtle > Flashy
- Không animate mọi thứ
- Respect `prefers-reduced-motion`

```css
/* Respect accessibility preferences */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 22. Component States (Universal)

MỌI interactive element PHẢI có 5 states sau.

### 22.1 State Definition

| State | When | Visual Change | Behavior |
|-------|------|---------------|----------|
| **Default** | Resting state | Base colors, no effects | Idle, waiting for interaction |
| **Hover** | Mouse over | Lighter bg, subtle shadow | Indicates interactivity |
| **Active** | Click/press down | Darker bg, pressed effect | Provides click feedback |
| **Focus** | Keyboard focus | Focus ring (2px, primary) | Keyboard navigation aid |
| **Disabled** | Non-interactive | 50% opacity, no pointer | Cannot be interacted with |

### 22.2 Universal State Pattern

```css
.interactive-element {
  /* Default - Resting state */
  background: var(--bg-primary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast) var(--ease-out);
  cursor: pointer;
}

/* Hover - Mouse over */
.interactive-element:hover:not(:disabled) {
  background: var(--bg-hover);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-sm);
}

/* Active - Pressed down */
.interactive-element:active:not(:disabled) {
  background: var(--bg-active);
  transform: scale(0.98);
  box-shadow: none;
}

/* Focus - Keyboard navigation */
.interactive-element:focus-visible {
  outline: var(--focus-ring-width) solid var(--focus-ring-color);
  outline-offset: var(--focus-ring-offset);
}

/* Remove default browser focus */
.interactive-element:focus {
  outline: none;
}

/* Disabled - Cannot interact */
.interactive-element:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}
```

### 22.3 State Priority

**Cascading priority** (top = highest):
1. **Disabled** - overrides all other states
2. **Active** - during click/press
3. **Focus** - keyboard navigation
4. **Hover** - mouse over
5. **Default** - resting state

**CSS selector order**:
```css
.button { /* Default */ }
.button:hover:not(:disabled) { /* Hover */ }
.button:focus-visible { /* Focus */ }
.button:active:not(:disabled) { /* Active */ }
.button:disabled { /* Disabled */ }
```

### 22.4 Checklist

Đảm bảo mỗi interactive element có:
- [ ] Default state rõ ràng (base appearance)
- [ ] Hover có visual feedback (color/shadow change)
- [ ] Active có pressed effect (scale/transform)
- [ ] Focus ring visible (keyboard accessibility)
- [ ] Disabled không thể interact (opacity + cursor)
- [ ] Transitions smooth (150-250ms)
- [ ] States không conflict với nhau

---

## 23. Icon System

Modern Clean design có icon usage patterns cụ thể.

### 23.1 Icon Sizes

| Size Name | Dimension | Use Case | Example Context |
|-----------|-----------|----------|-----------------|
| xs | 12px | Inline text, badges | "New" badge icon |
| sm | 16px | Buttons, inputs | Input prefix icon |
| md | 20px | Navigation, cards | Sidebar menu icons |
| lg | 24px | Headings, features | Section headers |
| xl | 32px | Empty states | "No data" illustration |
| 2xl | 48px+ | Hero, large illustrations | Landing page graphics |

### 23.2 Icon + Text Spacing

```css
.icon-text {
  display: inline-flex;
  align-items: center;
  gap: 8px; /* Fixed gap - đừng thay đổi */
}

/* Button với icon */
.button-with-icon {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  height: 40px;
}

/* Icon leading (trước text) */
.icon-leading {
  order: -1;
}

/* Icon trailing (sau text) */
.icon-trailing {
  order: 1;
}
```

### 23.3 Icon Libraries (Recommended)

**Lucide Icons** (Preferred):
- Clean, minimal, consistent stroke width
- Modern design language
- Well-balanced proportions
- https://lucide.dev

**Heroicons**:
- Designed by Tailwind CSS creators
- Solid & Outline variants
- Modern, professional
- https://heroicons.com

**Feather Icons**:
- Lightweight, simple
- Consistent 24x24 grid
- https://feathericons.com

### 23.4 Icon Styling Rules

```css
:root {
  --icon-stroke-width: 1.5px; /* or 2px for bold */
}

.icon {
  width: 20px;
  height: 20px;
  stroke-width: var(--icon-stroke-width);
  color: currentColor; /* Inherit text color */
  flex-shrink: 0; /* Prevent squishing */
}

/* Icon in buttons */
.button .icon {
  width: 16px;
  height: 16px;
}

/* Icon in headings */
h2 .icon, h3 .icon {
  width: 24px;
  height: 24px;
  color: var(--color-primary);
}
```

#### Quy Tắc

- ✅ Stroke width: **1.5-2px** cho consistency
- ✅ Align **center** với text baseline
- ❌ KHÔNG mix icon styles (outlined + filled) trong cùng context
- ✅ Icon color **match text color** trong cùng context
- ✅ Icons phải **accessible** (có aria-label hoặc hidden nếu decorative)

**Accessibility**:
```html
<!-- Icon có ý nghĩa semantic -->
<button>
  <icon aria-label="Search">Search icon</icon>
  Search
</button>

<!-- Icon chỉ decorative (có text đi kèm) -->
<button>
  <icon aria-hidden="true">Search icon</icon>
  Search
</button>

<!-- Icon-only button (phải có label) -->
<button aria-label="Search">
  <icon>Search icon</icon>
</button>
```

---

## Checklist Tổng Hợp

### Layout & Grid
- [ ] Container max-width + center
- [ ] 12-column grid system
- [ ] Spacing theo 8pt grid
- [ ] Mọi element bám grid
- [ ] Responsive breakpoints: 768/1024/1200px

### Spacing
- [ ] Internal ≤ External
- [ ] Icon-text: 8px
- [ ] Cards gap: 16-24px
- [ ] Sections: 48-80px
- [ ] Padding/margin là bội số 8

### Typography
- [ ] Scale rõ ràng (48/32/24/16/14)
- [ ] Line-height ~1.5-1.6
- [ ] Vertical rhythm align grid
- [ ] Font: Inter/Geist/System fonts
- [ ] Letter-spacing cho headings lớn

### Colors & Shadows
- [ ] ❌ KHÔNG dùng #000000
- [ ] ✅ Dùng neutral scale (#1f2933, #6b7280)
- [ ] Section numbers: primary color
- [ ] Text roles rõ ràng (heading/body/muted/disabled)
- [ ] Contrast ≥ 4.5:1 (WCAG AA)
- [ ] Shadows: subtle, layered (--shadow-sm/md/lg/xl)
- [ ] Border radius: consistent (4/8/12/16px)

### Components
- [ ] Button height 40-48px (≥44px mobile)
- [ ] Input height match buttons
- [ ] Focus states visible (2px ring, primary color)
- [ ] Loading states rõ ràng (spinner/skeleton/progress)
- [ ] Empty/error states complete
- [ ] Icons: consistent size & stroke width

### Layout 2 Cột
- [ ] Cùng cột grid start
- [ ] Width đồng đều (6/12 - 6/12)
- [ ] Padding consistent
- [ ] Header align với cards

### Modal & Dialog ⭐
- [ ] ❌ KHÔNG có 2 nút X
- [ ] ✅ CHỈ 1 nút X ở header
- [ ] ❌ KHÔNG có nút X trên overlay
- [ ] ✅ Footer bắt buộc khi có form: [Hủy] [Lưu]
- [ ] ESC key đóng modal
- [ ] Click outside có confirm nếu unsaved changes
- [ ] Focus trap trong modal
- [ ] Return focus về trigger khi đóng
- [ ] Body scroll locked khi modal mở
- [ ] Max-height 80-90vh, body scroll nếu dài

### States & Interactions
- [ ] All interactive elements có 5 states: default/hover/active/focus/disabled
- [ ] Transitions smooth (150-250ms)
- [ ] Respect prefers-reduced-motion
- [ ] Animations subtle, not flashy

### Accessibility
- [ ] Focus visible (WCAG 2.1 AA)
- [ ] Keyboard navigation (Tab, Enter, ESC, Arrows)
- [ ] ARIA labels cho icons và complex widgets
- [ ] Contrast đạt chuẩn (≥4.5:1 normal text, ≥3:1 large text)
- [ ] Screen reader friendly (semantic HTML)
- [ ] Touch targets ≥ 44px (mobile)

### Responsive
- [ ] Mobile-first CSS approach
- [ ] Breakpoints: 768px (tablet), 1024px (laptop), 1200px (desktop)
- [ ] 1 cột mobile, 2+ cột desktop
- [ ] Touch targets ≥ 44px height
- [ ] Font-size ≥ 16px trên inputs (tránh auto-zoom iOS)

---

## Best Practices Tổng Kết

### 1. **Consistency > Creativity**
Giữ patterns nhất quán quan trọng hơn sáng tạo. User cần predictability.

### 2. **8pt Grid Everything**
Mọi spacing phải là bội số 8 (8, 16, 24, 32, 40, 48, 64, 80).

### 3. **No Pure Black**
Dùng neutral scale cho text (#1f2933, #6b7280), không #000000.

### 4. **Subtle Shadows > Thick Borders**
Dùng soft shadows để tạo elevation thay vì borders dày.

### 5. **Focus States Required**
Bắt buộc cho accessibility - 2px ring, primary color, 2px offset.

### 6. **Mobile Touch Targets**
All interactive elements ≥ 44px height trên mobile.

### 7. **Loading Feedback Always**
Luôn có loading indicator (spinner/skeleton/progress).

### 8. **Error Handling Complete**
Empty states + error states đầy đủ, helpful messages.

### 9. **Semantic Colors Clear**
Primary/success/warning/danger phải rõ ràng và consistent.

### 10. **Animations: Less is More**
Subtle animations (150-250ms) > flashy effects. Respect prefers-reduced-motion.

---

## Quick Reference

### Spacing Scale
```
8px  → Tight (icon-text)
16px → Comfortable (between cards)
24px → Generous (section padding)
32px → Spacious (between groups)
48px → Large (section dividers)
64px → Extra large (hero padding)
80px → Huge (page sections)
```

### Component Heights
```
32px → Small buttons, badges
40px → Default buttons, inputs, tabs
48px → Large buttons, inputs
56px → Accordion headers, list items
```

### Border Radius
```
4px  → sm (badges, tags)
8px  → md (buttons, inputs)
12px → lg (cards)
16px → xl (modals)
9999px → full (pills, avatars)
```

### Shadows
```
--shadow-sm: Cards resting
--shadow-md: Dropdowns, hover states
--shadow-lg: Modals, popovers
--shadow-xl: Sticky headers, major elevation
```

### Transitions
```
150ms → Fast (hover, focus)
250ms → Base (dropdowns, tooltips)
350ms → Slow (modals, drawers)
500ms → Slower (page transitions)
```

---

  
  
  

---

# Bổ Sung: Layout Guidelines Complete Edition v2.1
## Phần Mở Rộng - Filter Panel, SearchSelect & Smart Filters

> **Mục đích**: Bổ sung vào `layout_guidelines_complete.md` v2.0  
> **Thêm mới**: Section 24–27 + cập nhật Section 10.2 Filter Bar  
> **Tập trung**: Right-column filter panel, SearchSelect/Combobox, Smart filter patterns

---

## CẬP NHẬT Section 10.2 — Filter Bar (Nâng Cấp)

### ⚠️ Vấn Đề Với Filter Bar Hiện Tại

Filter bar dạng `<input type="search">` thuần và `<select>` gốc không đủ cho dữ liệu từ database (danh sách dài, cần suggest khi gõ). **Tất cả search box và dropdown trong filter bar phải dùng SearchSelect component** (xem Section 25) — đây là **quy tắc toàn hệ thống**, xem Section 34.

### Filter Bar Patterns — 3 Kiểu

#### Kiểu 1: Inline Filter Bar (trên table/list)

```
┌────────────────────────────────────────────────────────────┐
│ [🔍 Tìm kiếm...  ▼] [Trạng thái ▼] [Kho hàng ▼] [🔧]     │
│  ↓ dropdown suggest                                        │
│  ┌──────────────────────┐                                  │
│  │ PXK-001 — Tiệm Sắt   │                                  │
│  │ PXK-032 — Cty TNHH   │                                  │
│  │ "tiệm" → 3 kết quả   │                                  │
│  └──────────────────────┘                                  │
│                               [2 bộ lọc ×]                │
└────────────────────────────────────────────────────────────┘
```

```html
<div class="filter-bar">
  <!-- ✅ Search chính: SearchSelect mode async, có dropdown suggest -->
  <div class="search-select search-select--async search-select--search-bar"
       id="filter-main-search"
       data-url="/api/search/suggest"
       data-placeholder="Tìm mã phiếu, tên khách hàng..."
       data-min-chars="1"
       data-debounce="200">
    <!-- Render bởi SearchSelect engine (Section 25) -->
    <!-- Dropdown suggest hiển thị kết quả khi gõ ≥ 1 ký tự -->
  </div>

  <!-- SearchSelect dropdowns (từ database) -->
  <div class="search-select" id="filter-status"><!-- xem Section 25 --></div>
  <div class="search-select" id="filter-warehouse"><!-- xem Section 25 --></div>

  <!-- More filters toggle -->
  <button class="filter-more-btn">
    <icon>SlidersHorizontal</icon>
    Bộ lọc
    <span class="filter-count-badge" hidden>0</span>
  </button>
</div>

<!-- Active filter chips -->
<div class="active-filters" hidden>
  <span class="filter-chip">
    Trạng thái: Đang hoạt động
    <button class="chip-remove" aria-label="Xóa bộ lọc">×</button>
  </span>
  <button class="clear-all-filters">Xóa tất cả</button>
</div>
```

```css
.filter-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
  flex-wrap: wrap;
}

/* ✅ Search chính trong filter bar: dùng SearchSelect, không dùng input thuần */
/* .filter-search-wrap + .filter-search ĐÃ BỊ XOÁ — thay bằng search-select--search-bar */
.search-select--search-bar {
  flex: 1;
  min-width: 220px;
  max-width: 360px;
  /* SearchSelect component tự handle trigger, dropdown, suggest */
  /* Xem Section 25 + Section 34 cho full spec */
}

/* Search-bar mode: trigger hiển thị như input (không phải button) */
.search-select--search-bar .ss-trigger {
  height: 40px;
  padding: 0 12px 0 36px; /* chỗ cho search icon bên trái */
  border-radius: var(--radius-md);
  cursor: text;            /* trông như input */
}

/* Icon kính lúp cố định bên trái */
.search-select--search-bar .ss-trigger::before {
  content: '';
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  background: url("data:image/svg+xml,...") center/contain no-repeat;
  opacity: 0.45;
  pointer-events: none;
}

/* Dropdown suggest của search bar */
.search-select--search-bar .ss-dropdown {
  min-width: 320px;        /* rộng hơn filter dropdown thông thường */
}

.search-select--search-bar .ss-option {
  /* Suggest item: hiển thị 2 dòng (mã + tên) */
  flex-direction: column;
  align-items: flex-start;
  padding: 8px 12px;
  gap: 2px;
}

.search-select--search-bar .ss-option-label {
  font-size: 14px;
  font-weight: 500;
}

.search-select--search-bar .ss-option-meta {
  font-size: 12px;
  color: var(--text-tertiary);
}

/* Filter count badge */
.filter-count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: var(--color-primary);
  color: white;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
  margin-left: 4px;
}

/* Active filter chips */
.active-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 4px 0 8px;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  background: var(--color-primary-subtle, #eff6ff);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border, #bfdbfe);
  border-radius: 9999px;
  font-size: 13px;
  font-weight: 500;
}

.chip-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border: none;
  background: transparent;
  color: currentColor;
  cursor: pointer;
  border-radius: 50%;
  font-size: 14px;
  line-height: 1;
}

.chip-remove:hover {
  background: rgba(var(--color-primary-rgb), 0.15);
}

.clear-all-filters {
  font-size: 13px;
  color: var(--text-muted);
  background: none;
  border: none;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.clear-all-filters:hover {
  color: var(--color-danger);
}
```

---

## 24. Right-Column Filter Panel (Filter Sidebar)

### 24.1 Khi Nào Dùng Right-Column Filter

| Tình huống | Kiểu Filter |
|------------|------------|
| ≤ 3 filter fields, ít options | Inline filter bar (trên list) |
| 4–8 filter fields | Right-column panel (sidebar) |
| > 8 filter fields, filter phức tạp | Right drawer (slide từ phải) |
| Mobile | Bottom sheet drawer |

### 24.2 Layout Anatomy — Main + Filter Panel

```
┌──────────────────────────────────────────────┬───────────────┐
│  HEADER / BREADCRUMB                         │               │
├──────────────────────────────────────────────┤               │
│  [🔍 Tìm kiếm...]   [+ Thêm]   [Xuất Excel] │  BỘ LỌC      │
├──────────────────────────────────────────────┤  ─────────    │
│                                              │               │
│  TABLE / LIST CONTENT                        │  Trạng thái   │
│                                              │  ○ ○ ○ ○     │
│  ┌──────┬──────┬──────┬──────┐               │               │
│  │ STT  │ Tên  │ Mã   │ ...  │               │  Kho hàng     │
│  ├──────┼──────┼──────┼──────┤               │  [🔍 Tìm...]  │
│  │  1   │ ...  │ ...  │ ...  │               │  □ Kho A      │
│  │  2   │ ...  │ ...  │ ...  │               │  □ Kho B      │
│  └──────┴──────┴──────┴──────┘               │               │
│                                              │  Ngày tạo     │
│  [Phân trang]                                │  [Từ] → [Đến] │
│                                              │               │
│                                              │  [Xóa lọc]    │
│                                              │  [Áp dụng]    │
└──────────────────────────────────────────────┴───────────────┘
```

**Grid layout**:
```css
.page-with-filter {
  display: grid;
  grid-template-columns: 1fr 280px; /* main + filter panel */
  gap: 24px;
  align-items: start;
}

/* Narrow filter panel */
.page-with-filter--narrow {
  grid-template-columns: 1fr 240px;
}

/* Wide filter panel (nhiều filters) */
.page-with-filter--wide {
  grid-template-columns: 1fr 320px;
}

/* Tablet: collapse panel thành button */
@media (max-width: 1023px) {
  .page-with-filter {
    grid-template-columns: 1fr;
  }
  .filter-panel {
    display: none;
  }
  .filter-panel--mobile-open {
    display: block;
    position: fixed;
    inset: 0 0 0 auto;
    width: min(320px, 90vw);
    z-index: 200;
    overflow-y: auto;
  }
}
```

### 24.3 Filter Panel Component

```html
<aside class="filter-panel" aria-label="Bộ lọc">
  <!-- Panel Header -->
  <div class="filter-panel-header">
    <h3 class="filter-panel-title">
      <icon aria-hidden="true">SlidersHorizontal</icon>
      Bộ lọc
    </h3>
    <!-- Active count badge -->
    <span class="filter-active-count" hidden aria-live="polite">0 đang dùng</span>
    <!-- Close button (mobile only) -->
    <button class="filter-panel-close" aria-label="Đóng bộ lọc">
      <icon>X</icon>
    </button>
  </div>

  <!-- Filter Sections -->
  <div class="filter-panel-body">

    <!-- Section: Trạng thái (Radio hoặc Checkbox) -->
    <div class="filter-section">
      <button class="filter-section-toggle" aria-expanded="true">
        <span class="filter-section-label">Trạng thái</span>
        <icon class="toggle-chevron">ChevronDown</icon>
      </button>
      <div class="filter-section-body">
        <label class="filter-checkbox-item">
          <input type="checkbox" name="status" value="active">
          <span class="filter-checkbox-label">
            <span class="status-dot status-dot--green"></span>
            Đang hoạt động
          </span>
          <span class="filter-count">24</span>
        </label>
        <label class="filter-checkbox-item">
          <input type="checkbox" name="status" value="inactive">
          <span class="filter-checkbox-label">
            <span class="status-dot status-dot--gray"></span>
            Ngừng hoạt động
          </span>
          <span class="filter-count">8</span>
        </label>
        <label class="filter-checkbox-item">
          <input type="checkbox" name="status" value="pending">
          <span class="filter-checkbox-label">
            <span class="status-dot status-dot--yellow"></span>
            Chờ xử lý
          </span>
          <span class="filter-count">3</span>
        </label>
      </div>
    </div>

    <div class="filter-divider"></div>

    <!-- Section: Kho hàng (SearchSelect từ DB) -->
    <div class="filter-section">
      <button class="filter-section-toggle" aria-expanded="true">
        <span class="filter-section-label">Kho hàng</span>
        <icon class="toggle-chevron">ChevronDown</icon>
      </button>
      <div class="filter-section-body">
        <!-- SearchSelect component (xem Section 25) -->
        <div class="search-select search-select--multi"
             data-url="/api/warehouses"
             data-placeholder="Tìm kho hàng...">
        </div>
      </div>
    </div>

    <div class="filter-divider"></div>

    <!-- Section: Khoảng ngày (Date Range) -->
    <div class="filter-section">
      <button class="filter-section-toggle" aria-expanded="false">
        <span class="filter-section-label">Ngày tạo</span>
        <icon class="toggle-chevron">ChevronDown</icon>
      </button>
      <div class="filter-section-body" hidden>
        <div class="date-range-wrap">
          <div class="date-field">
            <label class="date-label">Từ ngày</label>
            <input type="date" class="date-input">
          </div>
          <icon class="date-arrow">ArrowRight</icon>
          <div class="date-field">
            <label class="date-label">Đến ngày</label>
            <input type="date" class="date-input">
          </div>
        </div>
        <!-- Date quick-pick shortcuts -->
        <div class="date-shortcuts">
          <button class="date-shortcut">Hôm nay</button>
          <button class="date-shortcut">7 ngày qua</button>
          <button class="date-shortcut">Tháng này</button>
          <button class="date-shortcut">Quý này</button>
        </div>
      </div>
    </div>

    <div class="filter-divider"></div>

    <!-- Section: Khoảng giá trị (Range Slider) -->
    <div class="filter-section">
      <button class="filter-section-toggle" aria-expanded="false">
        <span class="filter-section-label">Giá trị đơn hàng</span>
        <icon class="toggle-chevron">ChevronDown</icon>
      </button>
      <div class="filter-section-body" hidden>
        <div class="range-inputs">
          <input type="number" class="range-input" placeholder="Từ" min="0">
          <span class="range-sep">–</span>
          <input type="number" class="range-input" placeholder="Đến" min="0">
        </div>
      </div>
    </div>

  </div><!-- /.filter-panel-body -->

  <!-- Panel Footer: Actions -->
  <div class="filter-panel-footer">
    <button class="filter-reset-btn" type="button">
      <icon>RotateCcw</icon>
      Xóa bộ lọc
    </button>
    <button class="filter-apply-btn button-primary" type="button">
      Áp dụng
    </button>
  </div>
</aside>
```

### 24.4 Filter Panel Styling

```css
/* ── Panel Container ──────────────────────────────── */
.filter-panel {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  display: flex;
  flex-direction: column;
  position: sticky;           /* Stick while scrolling main */
  top: calc(var(--header-height, 64px) + 16px);
  max-height: calc(100vh - var(--header-height, 64px) - 32px);
  overflow: hidden;
}

/* ── Panel Header ─────────────────────────────────── */
.filter-panel-header {
  display: flex;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-subtle);
  gap: 8px;
  flex-shrink: 0;
}

.filter-panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
  flex: 1;
}

.filter-active-count {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-primary);
  background: var(--color-primary-subtle);
  padding: 2px 8px;
  border-radius: 9999px;
}

.filter-panel-close {
  display: none; /* visible on mobile only */
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--text-muted);
}

@media (max-width: 1023px) {
  .filter-panel-close { display: flex; align-items: center; justify-content: center; }
}

/* ── Panel Body (scrollable) ──────────────────────── */
.filter-panel-body {
  overflow-y: auto;
  flex: 1;
  padding: 8px 0;

  /* Custom scrollbar */
  scrollbar-width: thin;
  scrollbar-color: var(--border-color) transparent;
}

.filter-panel-body::-webkit-scrollbar { width: 4px; }
.filter-panel-body::-webkit-scrollbar-thumb {
  background: var(--border-color);
  border-radius: 2px;
}

/* ── Filter Section ───────────────────────────────── */
.filter-section {
  padding: 0;
}

.filter-section-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 20px;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
  border-radius: 0;
  transition: background var(--transition-fast);
}

.filter-section-toggle:hover {
  background: var(--bg-hover);
}

.filter-section-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.toggle-chevron {
  width: 14px;
  height: 14px;
  color: var(--text-muted);
  transition: transform var(--transition-fast);
  flex-shrink: 0;
}

.filter-section-toggle[aria-expanded="true"] .toggle-chevron {
  transform: rotate(180deg);
}

.filter-section-body {
  padding: 4px 16px 12px;
}

/* ── Checkbox Items ───────────────────────────────── */
.filter-checkbox-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 4px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background var(--transition-fast);
}

.filter-checkbox-item:hover {
  background: var(--bg-hover);
}

.filter-checkbox-item input[type="checkbox"] {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  cursor: pointer;
  flex-shrink: 0;
  accent-color: var(--color-primary);
}

.filter-checkbox-label {
  flex: 1;
  font-size: 14px;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-count {
  font-size: 12px;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 1px 6px;
  border-radius: 9999px;
  font-variant-numeric: tabular-nums;
}

/* Status dot */
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.status-dot--green  { background: #10b981; }
.status-dot--gray   { background: #9ca3af; }
.status-dot--yellow { background: #f59e0b; }
.status-dot--red    { background: #ef4444; }
.status-dot--blue   { background: #3b82f6; }

/* ── Date Range ───────────────────────────────────── */
.date-range-wrap {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 12px;
}

.date-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.date-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
}

.date-input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: var(--bg-base);
  color: var(--text-primary);
  width: 100%;
}

.date-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(var(--color-primary-rgb), 0.1);
}

.date-arrow {
  width: 14px;
  height: 14px;
  color: var(--text-muted);
  margin-bottom: 10px;
  flex-shrink: 0;
}

.date-shortcuts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.date-shortcut {
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 500;
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 9999px;
  cursor: pointer;
  color: var(--text-secondary);
  transition: all var(--transition-fast);
}

.date-shortcut:hover,
.date-shortcut--active {
  background: var(--color-primary-subtle);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

/* ── Range Inputs ─────────────────────────────────── */
.range-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.range-input {
  flex: 1;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: var(--bg-base);
  color: var(--text-primary);
  min-width: 0;
}

.range-sep {
  color: var(--text-muted);
  flex-shrink: 0;
  font-size: 14px;
}

/* ── Divider ──────────────────────────────────────── */
.filter-divider {
  height: 1px;
  background: var(--border-subtle);
  margin: 4px 0;
}

/* ── Panel Footer ─────────────────────────────────── */
.filter-panel-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 20px;
  border-top: 1px solid var(--border-subtle);
  flex-shrink: 0;
  background: var(--bg-elevated);
}

.filter-reset-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-muted);
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 8px 0;
  flex: 1;
  transition: color var(--transition-fast);
}

.filter-reset-btn:hover {
  color: var(--color-danger);
}

.filter-apply-btn {
  flex: 2;
  height: 40px;
  border-radius: var(--radius-md);
  font-weight: 600;
  font-size: 14px;
}
```

### 24.5 Mobile: Filter Drawer

```css
/* Overlay khi mở drawer trên mobile */
.filter-panel-overlay {
  display: none;
}

@media (max-width: 1023px) {
  /* Trigger button */
  .filter-panel-trigger {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 40px;
    padding: 0 16px;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    background: var(--bg-elevated);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }

  /* Overlay */
  .filter-panel-overlay {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    z-index: 199;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--transition-base);
  }

  .filter-panel-overlay--visible {
    opacity: 1;
    pointer-events: auto;
  }

  /* Drawer slide in từ phải */
  .filter-panel {
    position: fixed;
    inset: 0 0 0 auto;
    width: min(320px, 90vw);
    max-height: 100vh;
    z-index: 200;
    border-radius: 0;
    transform: translateX(100%);
    transition: transform 350ms var(--ease-out);
    box-shadow: var(--shadow-xl);
  }

  .filter-panel--open {
    transform: translateX(0);
  }
}
```

```javascript
// Toggle filter drawer
const trigger = document.querySelector('.filter-panel-trigger');
const panel   = document.querySelector('.filter-panel');
const overlay = document.querySelector('.filter-panel-overlay');
const closeBtn = panel.querySelector('.filter-panel-close');

function openFilter() {
  panel.classList.add('filter-panel--open');
  overlay.classList.add('filter-panel-overlay--visible');
  document.body.style.overflow = 'hidden';
  panel.querySelector('button, input')?.focus();
}

function closeFilter() {
  panel.classList.remove('filter-panel--open');
  overlay.classList.remove('filter-panel-overlay--visible');
  document.body.style.overflow = '';
  trigger.focus(); // return focus
}

trigger?.addEventListener('click', openFilter);
closeBtn?.addEventListener('click', closeFilter);
overlay?.addEventListener('click', closeFilter);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeFilter();
});
```

---

## 25. SearchSelect / Combobox Component

### 25.1 Khi Nào Dùng

| Thành phần | Dùng khi |
|------------|----------|
| `<select>` native | < 5 options cố định, không cần search |
| **SearchSelect** | ≥ 5 options, dữ liệu từ DB, cần tìm kiếm |
| SearchSelect + Multi | Chọn nhiều giá trị từ danh sách dài |
| Async SearchSelect | Dữ liệu lớn (> 50), load từ API theo từ khóa |

### 25.2 Anatomy Diagram

```
┌─────────────────────────────────────┐  ← Trigger (input-like)
│ 🔍  Tìm hoặc chọn...           ▾   │
└─────────────────────────────────────┘
         ↓ khi click/focus
┌─────────────────────────────────────┐
│ [🔍 Nhập để tìm kiếm...        ]   │  ← Search input (inside dropdown)
├─────────────────────────────────────┤
│ ● Kho Hà Nội            ✓ selected │  ← Option (selected)
│   Kho Hồ Chí Minh                  │  ← Option
│   Kho Đà Nẵng                      │
│   ...                               │
│ ───────────────────────────────     │  ← Divider (optional)
│ + Thêm mới "kho abc"               │  ← Create option (optional)
├─────────────────────────────────────┤
│ [Không tìm thấy kết quả]           │  ← Empty state
└─────────────────────────────────────┘

Trạng thái đã chọn (Multi-select):
┌─────────────────────────────────────┐
│ [Kho HN ×] [Kho HCM ×]  Thêm... ▾ │
└─────────────────────────────────────┘
```

### 25.3 HTML Structure

```html
<!-- Single SearchSelect -->
<div class="ss-root" 
     role="combobox"
     aria-haspopup="listbox"
     aria-expanded="false">

  <!-- Trigger -->
  <button class="ss-trigger" type="button" aria-label="Chọn kho hàng">
    <span class="ss-value-display">
      <!-- Khi chưa chọn: -->
      <span class="ss-placeholder">Chọn kho hàng...</span>
      <!-- Khi đã chọn (JS thay thế): -->
      <!-- <span class="ss-selected-label">Kho Hà Nội</span> -->
    </span>
    <icon class="ss-chevron" aria-hidden="true">ChevronDown</icon>
  </button>

  <!-- Dropdown -->
  <div class="ss-dropdown" role="listbox" hidden>
    <!-- Search box -->
    <div class="ss-search-wrap">
      <icon class="ss-search-icon" aria-hidden="true">Search</icon>
      <input type="text"
             class="ss-search-input"
             placeholder="Tìm kiếm..."
             autocomplete="off"
             aria-label="Tìm kiếm trong danh sách"
             role="searchbox">
      <button class="ss-search-clear" hidden aria-label="Xóa tìm kiếm">
        <icon>X</icon>
      </button>
    </div>

    <!-- Loading state -->
    <div class="ss-loading" hidden aria-live="polite">
      <div class="ss-spinner"></div>
      <span>Đang tải...</span>
    </div>

    <!-- Options list -->
    <ul class="ss-options" aria-label="Danh sách lựa chọn">
      <li class="ss-option" role="option" data-value="hn" aria-selected="false">
        <span class="ss-option-check" aria-hidden="true"></span>
        <span class="ss-option-label">Kho Hà Nội</span>
        <span class="ss-option-meta">HN</span>  <!-- optional metadata -->
      </li>
      <li class="ss-option" role="option" data-value="hcm" aria-selected="false">
        <span class="ss-option-check" aria-hidden="true"></span>
        <span class="ss-option-label">Kho Hồ Chí Minh</span>
        <span class="ss-option-meta">HCM</span>
      </li>
    </ul>

    <!-- Empty state -->
    <div class="ss-empty" hidden>
      <icon>SearchX</icon>
      <span>Không tìm thấy kết quả</span>
    </div>

    <!-- Create new option (optional) -->
    <div class="ss-create-option" hidden>
      <button class="ss-create-btn" type="button">
        <icon>Plus</icon>
        Thêm "<span class="ss-create-label"></span>"
      </button>
    </div>
  </div>
</div>

<!-- Multi SearchSelect -->
<div class="ss-root ss-root--multi" role="combobox" aria-multiselectable="true">
  <div class="ss-trigger ss-trigger--multi">
    <!-- Selected tags -->
    <div class="ss-tags" aria-label="Đã chọn">
      <!-- JS thêm dynamically -->
    </div>
    <!-- Inline input to trigger search -->
    <input type="text"
           class="ss-inline-input"
           placeholder="Thêm..."
           autocomplete="off">
    <icon class="ss-chevron">ChevronDown</icon>
  </div>
  <div class="ss-dropdown" role="listbox" hidden><!-- same structure --></div>
</div>
```

### 25.4 CSS

```css
/* ── Root ─────────────────────────────────────────── */
.ss-root {
  position: relative;
  width: 100%;
  font-size: 14px;
  --ss-height: 40px;
  --ss-radius: var(--radius-md, 8px);
  --ss-border: var(--border-color, #d1d5db);
  --ss-bg: var(--bg-elevated, #fff);
  --ss-primary: var(--color-primary, #3b82f6);
}

/* ── Trigger ──────────────────────────────────────── */
.ss-trigger {
  display: flex;
  align-items: center;
  width: 100%;
  height: var(--ss-height);
  padding: 0 12px;
  background: var(--ss-bg);
  border: 1px solid var(--ss-border);
  border-radius: var(--ss-radius);
  cursor: pointer;
  text-align: left;
  transition: border-color var(--transition-fast, 150ms),
              box-shadow   var(--transition-fast, 150ms);
}

.ss-trigger:hover {
  border-color: var(--text-muted, #9ca3af);
}

.ss-root[aria-expanded="true"] .ss-trigger,
.ss-trigger:focus-visible {
  outline: none;
  border-color: var(--ss-primary);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.ss-value-display {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ss-placeholder {
  color: var(--text-muted, #9ca3af);
}

.ss-selected-label {
  color: var(--text-primary, #111827);
  font-weight: 500;
}

.ss-chevron {
  width: 16px;
  height: 16px;
  color: var(--text-muted);
  flex-shrink: 0;
  margin-left: 8px;
  transition: transform var(--transition-fast, 150ms);
}

.ss-root[aria-expanded="true"] .ss-chevron {
  transform: rotate(180deg);
}

/* ── Dropdown ─────────────────────────────────────── */
.ss-dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  background: var(--ss-bg);
  border: 1px solid var(--ss-border);
  border-radius: var(--ss-radius);
  box-shadow: var(--shadow-lg, 0 10px 40px rgba(0,0,0,0.12));
  z-index: 100;
  overflow: hidden;

  /* Animation */
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
  transition: opacity 150ms ease, transform 150ms ease;
  pointer-events: none;
}

.ss-dropdown[data-visible="true"] {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

/* ── Search wrap ──────────────────────────────────── */
.ss-search-wrap {
  display: flex;
  align-items: center;
  padding: 8px;
  border-bottom: 1px solid var(--border-subtle, #f3f4f6);
  gap: 6px;
}

.ss-search-icon {
  width: 14px;
  height: 14px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.ss-search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 14px;
  background: transparent;
  color: var(--text-primary);
  min-width: 0;
}

.ss-search-input::placeholder {
  color: var(--text-muted);
}

.ss-search-clear {
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  cursor: pointer;
  color: var(--text-muted);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ss-search-clear:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

/* ── Options list ─────────────────────────────────── */
.ss-options {
  list-style: none;
  margin: 0;
  padding: 4px;
  max-height: 280px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--border-color) transparent;
}

.ss-options::-webkit-scrollbar { width: 4px; }
.ss-options::-webkit-scrollbar-thumb {
  background: var(--border-color);
  border-radius: 2px;
}

.ss-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: calc(var(--ss-radius) - 2px);
  cursor: pointer;
  transition: background var(--transition-fast, 150ms);
  user-select: none;
}

.ss-option:hover,
.ss-option[data-focused="true"] {
  background: var(--bg-hover, #f9fafb);
}

.ss-option[aria-selected="true"] {
  background: var(--color-primary-subtle, #eff6ff);
  color: var(--color-primary);
}

/* Checkmark for selected */
.ss-option-check {
  width: 16px;
  height: 16px;
  border: 1.5px solid var(--ss-border);
  border-radius: 4px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast, 150ms);
}

.ss-option[aria-selected="true"] .ss-option-check {
  background: var(--ss-primary);
  border-color: var(--ss-primary);
}

.ss-option[aria-selected="true"] .ss-option-check::after {
  content: '';
  width: 4px;
  height: 7px;
  border: 2px solid white;
  border-top: none;
  border-left: none;
  transform: rotate(45deg) translate(-1px, -1px);
}

.ss-option-label {
  flex: 1;
  font-size: 14px;
  line-height: 1.4;
  color: inherit;
}

/* Highlight search term */
.ss-option-label mark {
  background: transparent;
  color: var(--ss-primary);
  font-weight: 600;
}

.ss-option-meta {
  font-size: 12px;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 1px 6px;
  border-radius: 4px;
}

/* ── Loading ──────────────────────────────────────── */
.ss-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  color: var(--text-muted);
  font-size: 13px;
}

.ss-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-subtle);
  border-top-color: var(--ss-primary);
  border-radius: 50%;
  animation: ss-spin 600ms linear infinite;
  flex-shrink: 0;
}

@keyframes ss-spin {
  to { transform: rotate(360deg); }
}

/* ── Empty state ──────────────────────────────────── */
.ss-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 20px 16px;
  color: var(--text-muted);
  font-size: 13px;
  text-align: center;
}

.ss-empty icon {
  width: 24px;
  height: 24px;
  color: var(--border-color);
}

/* ── Create option ────────────────────────────────── */
.ss-create-option {
  padding: 4px 8px 8px;
  border-top: 1px solid var(--border-subtle);
}

.ss-create-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  background: transparent;
  border-radius: calc(var(--ss-radius) - 2px);
  cursor: pointer;
  font-size: 14px;
  color: var(--ss-primary);
  font-weight: 500;
  text-align: left;
  transition: background var(--transition-fast, 150ms);
}

.ss-create-btn:hover {
  background: var(--color-primary-subtle, #eff6ff);
}

/* ── Multi-select tags ────────────────────────────── */
.ss-trigger--multi {
  height: auto;
  min-height: var(--ss-height);
  padding: 4px 8px;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.ss-tags {
  display: contents; /* let tags flow inline */
}

.ss-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  background: var(--color-primary-subtle, #eff6ff);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border, #bfdbfe);
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  max-width: 150px;
}

.ss-tag-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.ss-tag-remove {
  width: 14px;
  height: 14px;
  border: none;
  background: transparent;
  cursor: pointer;
  color: currentColor;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  flex-shrink: 0;
  padding: 0;
  font-size: 12px;
}

.ss-tag-remove:hover {
  background: rgba(var(--color-primary-rgb), 0.2);
}

.ss-inline-input {
  flex: 1;
  min-width: 80px;
  border: none;
  outline: none;
  font-size: 14px;
  background: transparent;
  height: 28px;
  padding: 0 4px;
  color: var(--text-primary);
}

.ss-inline-input::placeholder {
  color: var(--text-muted);
}
```

### 25.5 JavaScript — SearchSelect Engine

```javascript
class SearchSelect {
  /**
   * @param {HTMLElement} root     - .ss-root element
   * @param {Object}      options
   * @param {Array|String} options.data  - static array OR api endpoint URL
   * @param {Boolean}     options.multi  - enable multi-select
   * @param {Boolean}     options.creatable - allow create new option
   * @param {Function}    options.onChange - callback(value, label)
   * @param {Number}      options.debounce - ms debounce for async search (default 300)
   */
  constructor(root, options = {}) {
    this.root      = root;
    this.options   = options;
    this.isOpen    = false;
    this.selected  = options.multi ? [] : null;
    this.query     = '';
    this.allItems  = [];
    this._debounceTimer = null;

    this._init();
  }

  _init() {
    this.trigger    = this.root.querySelector('.ss-trigger');
    this.dropdown   = this.root.querySelector('.ss-dropdown');
    this.searchInput= this.root.querySelector('.ss-search-input');
    this.optionsList= this.root.querySelector('.ss-options');
    this.loadingEl  = this.root.querySelector('.ss-loading');
    this.emptyEl    = this.root.querySelector('.ss-empty');
    this.clearBtn   = this.root.querySelector('.ss-search-clear');
    this.createEl   = this.root.querySelector('.ss-create-option');
    this.createLabel= this.root.querySelector('.ss-create-label');

    // Load static data immediately
    if (Array.isArray(this.options.data)) {
      this.allItems = this.options.data;
      this._renderOptions(this.allItems);
    }

    this._bindEvents();
  }

  _bindEvents() {
    // Open/close
    this.trigger.addEventListener('click', () => this._toggle());

    // Keyboard on trigger
    this.trigger.addEventListener('keydown', e => {
      if (['Enter', ' ', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        this._open();
      }
    });

    // Search input
    this.searchInput?.addEventListener('input', e => {
      this.query = e.target.value;
      this.clearBtn.hidden = !this.query;
      this._onSearch(this.query);
    });

    // Clear search
    this.clearBtn?.addEventListener('click', () => {
      this.searchInput.value = '';
      this.query = '';
      this.clearBtn.hidden = true;
      this._onSearch('');
      this.searchInput.focus();
    });

    // Option click (delegated)
    this.optionsList.addEventListener('click', e => {
      const option = e.target.closest('.ss-option');
      if (option) this._selectOption(option.dataset.value, option);
    });

    // Create new
    this.root.querySelector('.ss-create-btn')?.addEventListener('click', () => {
      this.options.onCreate?.(this.query);
    });

    // Close on outside click
    document.addEventListener('click', e => {
      if (!this.root.contains(e.target)) this._close();
    });

    // Keyboard navigation
    this.root.addEventListener('keydown', e => this._handleKeydown(e));
  }

  _onSearch(query) {
    if (typeof this.options.data === 'string') {
      // Async: debounce API call
      clearTimeout(this._debounceTimer);
      this._debounceTimer = setTimeout(() => this._fetchAsync(query), this.options.debounce ?? 300);
    } else {
      // Sync: filter local data
      const filtered = this.allItems.filter(item =>
        item.label.toLowerCase().includes(query.toLowerCase())
      );
      this._renderOptions(filtered);
    }

    // Show/hide create option
    if (this.createEl && query) {
      this.createLabel.textContent = query;
      this.createEl.hidden = false;
    } else if (this.createEl) {
      this.createEl.hidden = true;
    }
  }

  async _fetchAsync(query) {
    this._showLoading(true);
    try {
      const url = new URL(this.options.data, location.origin);
      if (query) url.searchParams.set('q', query);
      const res  = await fetch(url);
      const data = await res.json();
      this._renderOptions(data);
    } catch (err) {
      console.error('SearchSelect fetch error:', err);
      this._showEmpty();
    } finally {
      this._showLoading(false);
    }
  }

  _renderOptions(items) {
    this.optionsList.innerHTML = '';

    if (!items.length) {
      this.emptyEl.hidden = false;
      return;
    }
    this.emptyEl.hidden = true;

    items.forEach(item => {
      const isSelected = this.options.multi
        ? this.selected.some(s => s.value === item.value)
        : this.selected?.value === item.value;

      const li = document.createElement('li');
      li.className = 'ss-option';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      li.dataset.value = item.value;

      // Highlight match
      const label = this.query
        ? item.label.replace(
            new RegExp(`(${this.query})`, 'gi'),
            '<mark>$1</mark>'
          )
        : item.label;

      li.innerHTML = `
        <span class="ss-option-check" aria-hidden="true"></span>
        <span class="ss-option-label">${label}</span>
        ${item.meta ? `<span class="ss-option-meta">${item.meta}</span>` : ''}
      `;
      this.optionsList.appendChild(li);
    });
  }

  _selectOption(value, el) {
    const label = el.querySelector('.ss-option-label').textContent;

    if (this.options.multi) {
      const idx = this.selected.findIndex(s => s.value === value);
      if (idx >= 0) {
        this.selected.splice(idx, 1);
        el.setAttribute('aria-selected', 'false');
      } else {
        this.selected.push({ value, label });
        el.setAttribute('aria-selected', 'true');
      }
      this._renderTags();
    } else {
      this.selected = { value, label };
      this._updateTriggerDisplay();
      this._close();
    }

    this.options.onChange?.(this.selected);
  }

  _renderTags() {
    const tagsEl = this.root.querySelector('.ss-tags');
    if (!tagsEl) return;
    tagsEl.innerHTML = this.selected.map(s => `
      <span class="ss-tag" data-value="${s.value}">
        <span class="ss-tag-label">${s.label}</span>
        <button class="ss-tag-remove" type="button" aria-label="Xóa ${s.label}">×</button>
      </span>
    `).join('');

    // Remove tag handlers
    tagsEl.querySelectorAll('.ss-tag-remove').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const value = btn.closest('.ss-tag').dataset.value;
        this.selected = this.selected.filter(s => s.value !== value);
        this._renderTags();
        this._renderOptions(this.allItems);
        this.options.onChange?.(this.selected);
      });
    });
  }

  _updateTriggerDisplay() {
    const display = this.root.querySelector('.ss-value-display');
    if (!display) return;
    if (this.selected) {
      display.innerHTML = `<span class="ss-selected-label">${this.selected.label}</span>`;
    } else {
      display.innerHTML = `<span class="ss-placeholder">${this.options.placeholder ?? 'Chọn...'}</span>`;
    }
  }

  _handleKeydown(e) {
    const options = [...this.optionsList.querySelectorAll('.ss-option')];
    const focused = this.optionsList.querySelector('[data-focused="true"]');
    let idx = options.indexOf(focused);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this._focusOption(options, Math.min(idx + 1, options.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        this._focusOption(options, Math.max(idx - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (focused) this._selectOption(focused.dataset.value, focused);
        break;
      case 'Escape':
        this._close();
        this.trigger.focus();
        break;
    }
  }

  _focusOption(options, idx) {
    options.forEach(o => o.removeAttribute('data-focused'));
    if (options[idx]) {
      options[idx].setAttribute('data-focused', 'true');
      options[idx].scrollIntoView({ block: 'nearest' });
    }
  }

  _showLoading(show) {
    if (this.loadingEl) this.loadingEl.hidden = !show;
    if (this.optionsList) this.optionsList.hidden = show;
  }

  _showEmpty() {
    if (this.emptyEl) this.emptyEl.hidden = false;
    if (this.optionsList) this.optionsList.innerHTML = '';
  }

  _open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.root.setAttribute('aria-expanded', 'true');
    this.dropdown.hidden = false;
    requestAnimationFrame(() => {
      this.dropdown.setAttribute('data-visible', 'true');
    });
    this.searchInput?.focus();

    // Async: load on open if no data yet
    if (typeof this.options.data === 'string' && !this.allItems.length) {
      this._fetchAsync('');
    }
  }

  _close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.setAttribute('aria-expanded', 'false');
    this.dropdown.removeAttribute('data-visible');
    setTimeout(() => { this.dropdown.hidden = true; }, 150);
  }

  _toggle() {
    this.isOpen ? this._close() : this._open();
  }

  /** Public API */
  getValue()  { return this.selected; }
  reset()     {
    this.selected = this.options.multi ? [] : null;
    this._updateTriggerDisplay();
    this._renderTags();
    this.options.onChange?.(this.selected);
  }
}

/* ── Usage examples ─────────────────────────────── */

// Single select, static data
new SearchSelect(document.getElementById('filter-status'), {
  data: [
    { value: 'active',   label: 'Đang hoạt động', meta: '24' },
    { value: 'inactive', label: 'Ngừng hoạt động', meta: '8' },
    { value: 'pending',  label: 'Chờ xử lý', meta: '3' },
  ],
  placeholder: 'Chọn trạng thái...',
  onChange: (val) => applyFilter('status', val),
});

// Single select, async từ API
new SearchSelect(document.getElementById('filter-warehouse'), {
  data: '/api/warehouses/search',
  placeholder: 'Tìm kho hàng...',
  debounce: 300,
  onChange: (val) => applyFilter('warehouse', val),
});

// Multi-select, async
new SearchSelect(document.getElementById('filter-categories'), {
  data: '/api/categories',
  multi: true,
  creatable: true,
  placeholder: 'Thêm danh mục...',
  onChange: (vals) => applyFilter('categories', vals),
  onCreate: (query) => createCategory(query),
});
```

### 25.6 SearchSelect trong Form (không chỉ filter)

Khi dùng trong form thao tác dữ liệu, đặt trong `.form-field` chuẩn:

```html
<div class="form-field">
  <label class="form-label" for="ss-supplier">
    Nhà cung cấp <span class="required">*</span>
  </label>

  <div class="ss-root" id="ss-supplier" role="combobox">
    <!-- SearchSelect component -->
  </div>

  <span class="form-helper">Chọn từ danh sách hoặc nhập để tìm kiếm</span>
  <span class="form-error" hidden>Vui lòng chọn nhà cung cấp</span>
</div>
```

**Validation state**:
```css
/* Error state */
.form-field--error .ss-trigger {
  border-color: var(--color-danger);
}
.form-field--error .ss-trigger:focus-within {
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
}

/* Success state */
.form-field--success .ss-trigger {
  border-color: var(--color-success);
}
```

---

## 26. Smart Filter State Management

### 26.1 URL State — Filter Params Trong URL

```javascript
/**
 * Sync filter state với URL params
 * Cho phép: bookmark, copy link, back button hoạt động đúng
 */
const FilterStateManager = {
  // Đọc filters từ URL
  read() {
    const params = new URLSearchParams(location.search);
    return {
      search:    params.get('q')          ?? '',
      status:    params.getAll('status'),
      warehouse: params.getAll('warehouse'),
      dateFrom:  params.get('from')       ?? '',
      dateTo:    params.get('to')         ?? '',
      page:      parseInt(params.get('page') ?? '1'),
    };
  },

  // Ghi filters vào URL (không reload trang)
  write(filters) {
    const params = new URLSearchParams();
    if (filters.search)    params.set('q', filters.search);
    filters.status?.forEach(v  => params.append('status',    v));
    filters.warehouse?.forEach(v => params.append('warehouse', v));
    if (filters.dateFrom)  params.set('from', filters.dateFrom);
    if (filters.dateTo)    params.set('to',   filters.dateTo);
    if (filters.page > 1)  params.set('page', filters.page);

    // Update URL không reload
    const newUrl = `${location.pathname}${params.toString() ? '?' + params : ''}`;
    history.pushState({ filters }, '', newUrl);
  },

  // Đếm active filters (trừ page và search)
  countActive(filters) {
    let count = 0;
    if (filters.status?.length)    count += filters.status.length;
    if (filters.warehouse?.length) count += filters.warehouse.length;
    if (filters.dateFrom || filters.dateTo) count++;
    return count;
  },

  // Reset tất cả filters
  clear() {
    history.pushState({}, '', location.pathname);
  }
};
```

### 26.2 Hiển Thị Active Filters (Filter Summary Bar)

```html
<!-- Filter summary bar - hiển thị khi có ≥ 1 filter active -->
<div class="filter-summary" aria-live="polite" hidden>
  <span class="filter-summary-text">
    Đang lọc:
  </span>
  <div class="filter-chips" role="list">
    <!-- JS generate dynamically -->
  </div>
  <button class="filter-clear-all">
    <icon>X</icon>
    Xóa tất cả bộ lọc
  </button>
</div>
```

```javascript
function renderFilterSummary(filters, labels) {
  const bar   = document.querySelector('.filter-summary');
  const chips = bar.querySelector('.filter-chips');
  const items = [];

  // Build chip list
  if (filters.search) {
    items.push({ key: 'search', label: `Tìm: "${filters.search}"` });
  }
  filters.status?.forEach(v => {
    items.push({ key: `status:${v}`, label: `Trạng thái: ${labels.status[v]}` });
  });
  filters.warehouse?.forEach(v => {
    items.push({ key: `warehouse:${v}`, label: `Kho: ${labels.warehouse[v]}` });
  });
  if (filters.dateFrom || filters.dateTo) {
    const from = filters.dateFrom || '...';
    const to   = filters.dateTo   || '...';
    items.push({ key: 'date', label: `Ngày: ${from} → ${to}` });
  }

  // Render
  bar.hidden = items.length === 0;
  chips.innerHTML = items.map(item => `
    <span class="filter-chip" role="listitem">
      ${item.label}
      <button class="chip-remove"
              data-filter-key="${item.key}"
              aria-label="Xóa bộ lọc ${item.label}">×</button>
    </span>
  `).join('');

  // Handle remove
  chips.querySelectorAll('.chip-remove').forEach(btn => {
    btn.addEventListener('click', () => removeFilter(btn.dataset.filterKey));
  });
}
```

### 26.3 Saved Filters (Filter Presets)

```html
<!-- Saved presets dropdown -->
<div class="filter-presets">
  <button class="filter-presets-trigger">
    <icon>Bookmark</icon>
    Bộ lọc đã lưu
    <icon>ChevronDown</icon>
  </button>
  <div class="filter-presets-dropdown" hidden>
    <div class="preset-list">
      <button class="preset-item" data-preset-id="1">
        <icon>Filter</icon>
        <span>Đơn hàng tháng này</span>
        <button class="preset-delete" aria-label="Xóa preset">
          <icon>Trash2</icon>
        </button>
      </button>
    </div>
    <div class="preset-save">
      <button class="preset-save-btn">
        <icon>Plus</icon>
        Lưu bộ lọc hiện tại
      </button>
    </div>
  </div>
</div>
```

---

## 27. Checklist Bổ Sung — Filter & SearchSelect

### Filter Panel
- [ ] Right-column panel sticky, cuộn độc lập với main content
- [ ] Collapsible sections với arrow rotate animation
- [ ] Filter section labels uppercase, muted color
- [ ] Checkbox items có count badge số lượng kết quả
- [ ] Date range có quick-pick shortcuts
- [ ] "Xóa bộ lọc" button visible và nằm trong footer
- [ ] "Áp dụng" button primary, full width phần còn lại
- [ ] Mobile: drawer từ phải + overlay + ESC closes
- [ ] Active filter count badge trên trigger button (mobile)

### SearchSelect / Combobox
- [ ] KHÔNG dùng `<select>` native cho data từ database
- [ ] Trigger trông như input (border, height 40px, border-radius match)
- [ ] Search box BÊN TRONG dropdown (không phải input riêng bên ngoài)
- [ ] Highlight từ khóa tìm kiếm trong option labels
- [ ] Options max-height 280px + scroll
- [ ] Loading state (spinner) khi fetch async
- [ ] Empty state khi không tìm thấy kết quả
- [ ] Keyboard: Arrow Up/Down navigate, Enter select, Escape close
- [ ] Multi-select: tags inline trong trigger
- [ ] Tags có × remove button với aria-label
- [ ] Chevron rotate 180° khi mở
- [ ] Click outside để đóng dropdown
- [ ] Focus trap: khi open, focus vào search input
- [ ] Debounce async search (300ms mặc định)
- [ ] Dropdown animation: fade + translateY nhẹ (150ms)
- [ ] Validation state: error border đỏ, success border xanh
- [ ] Font-size ≥ 16px trên iOS (tránh auto-zoom)

### Smart Filter State
- [ ] Filter state sync với URL params (pushState)
- [ ] Filter summary bar xuất hiện khi có active filters
- [ ] Từng chip có × để remove filter riêng lẻ
- [ ] "Xóa tất cả" button trên summary bar
- [ ] Filter count badge trên "Bộ lọc" button (mobile/tablet)
- [ ] Back button hoạt động đúng (restore filters từ URL)

---

## 28. CSS Custom Properties Bổ Sung

Thêm vào `:root` của design system:

```css
:root {
  /* SearchSelect & Filter extras */
  --color-primary-subtle:  #eff6ff;
  --color-primary-border:  #bfdbfe;
  --color-primary-rgb:     59, 130, 246;

  /* Filter panel */
  --filter-panel-width:    280px;
  --filter-panel-width-lg: 320px;
  --header-height:         64px;

  /* Status colors */
  --status-active:   #10b981;
  --status-inactive: #9ca3af;
  --status-pending:  #f59e0b;
  --status-danger:   #ef4444;
  --status-info:     #3b82f6;

  /* Z-index scale */
  --z-dropdown:    100;
  --z-sticky:      200;
  --z-drawer:      300;
  --z-modal:       400;
  --z-toast:       500;
}
```

---

**Version**: 2.2 (Complete Edition)  
**Thêm vào**: layout_guidelines_complete.md v2.0  
**Bổ sung**: Section 24–28 (Filter, SearchSelect) + Section 29 (Print Design) + Section 30 (Dev Print Guide)

---

## 30. Developer Guide — Implement Print Template (Mẫu In)

> **Đối tượng**: Dev frontend/fullstack implement màn hình preview + xuất PDF  
> **Áp dụng cho**: Biên bản, hợp đồng, phiếu in, báo cáo — mọi tài liệu cần in ra giấy  
> **Đọc trước**: Section 29 (Print Layout Design) để nắm thiết kế tổng thể

---

### 30.1 Mental Model: Hai Chế Độ Song Song

Tài liệu in LUÔN tồn tại ở **2 chế độ** — dev phải xử lý cả hai:

```
┌─────────────────────────────────────────────────────────────┐
│                    CÙNG MỘT HTML/COMPONENT                 │
│                                                             │
│  ┌──────────────────────┐    ┌──────────────────────────┐  │
│  │   SCREEN MODE        │    │   PRINT / PDF MODE       │  │
│  │   (Preview trong app)│    │   (@media print / PDF)   │  │
│  │                      │    │                          │  │
│  │  ✅ Action buttons   │    │  ❌ Ẩn tất cả buttons    │  │
│  │  ✅ Status badges    │    │  ✅ Giữ text trạng thái  │  │
│  │  ✅ "Yêu cầu ký lại" │    │  ❌ Ẩn UI button         │  │
│  │  ✅ Hover, scroll    │    │  ❌ Không có hover/scroll│  │
│  │  ✅ Màu nền đậm      │    │  ❌ Chỉ màu rất nhạt     │  │
│  │  ✅ px / rem units   │    │  ✅ pt / mm units        │  │
│  │  ✅ Box shadow card  │    │  ❌ Không shadow          │  │
│  └──────────────────────┘    └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

**Nguyên tắc cốt lõi**: Không tạo 2 file HTML riêng biệt. Dùng CSS classes + `@media print` để toggle.

---

### 30.2 CSS Class System — Screen vs Print

#### Hai class bắt buộc trên MỌI element liên quan

```css
/* ── Class cơ bản ─────────────────────────────── */

/* Chỉ hiển thị trên màn hình, ẩn khi in */
.screen-only {
  /* không cần gì ở đây — default visible */
}

/* Chỉ hiển thị khi in, ẩn trên màn hình */
.print-only {
  display: none;
}

/* ── @media print overrides ────────────────────── */
@media print {
  .screen-only { display: none !important; }
  .print-only  { display: block !important; } /* hoặc flex, table-row... */
}
```

#### Ví dụ áp dụng (BBBG)

```html
<!-- Button "Yêu cầu ký lại" — CHỈ trên screen -->
<button class="screen-only btn-request-resign">
  Yêu cầu ký lại
</button>

<!-- Trạng thái ký dạng text — CHỈ khi in -->
<span class="print-only sig-status-text">
  Đã ký digital ngày 11/11/2025
</span>

<!-- Badge xác nhận — hiển thị CẢ HAI mode (không cần class) -->
<div class="sig-digital-badge">
  ✓ ĐÃ KÝ DIGITAL 11/11/2025
</div>

<!-- Action bar toàn bộ (Print, Download, Send...) -->
<div class="doc-actions screen-only">
  <button class="btn-print">In tài liệu</button>
  <button class="btn-download">Tải PDF</button>
  <button class="btn-send">Gửi email</button>
</div>
```

#### Extended class set — đầy đủ cho mọi tình huống

```css
/* ── Visibility helpers ────────────────────────── */
@media print {
  .screen-only,
  .no-print           { display: none !important; }

  .print-only         { display: block !important; }
  .print-only--flex   { display: flex !important; }
  .print-only--inline { display: inline !important; }
  .print-only--cell   { display: table-cell !important; }
}

/* ── Layout helpers (print only) ───────────────── */
@media print {
  /* Không vỡ trang ở giữa element này */
  .print-no-break     { page-break-inside: avoid; break-inside: avoid; }

  /* Luôn bắt đầu trang mới TRƯỚC element này */
  .print-break-before { page-break-before: always; break-before: page; }

  /* Luôn bắt đầu trang mới SAU element này */
  .print-break-after  { page-break-after: always;  break-after: page; }

  /* Trang mới khi cần (không bắt buộc) */
  .print-break-auto   { page-break-before: auto; }
}

/* ── Color correction (in ấn) ───────────────────── */
@media print {
  /* Giữ màu nền khi in (mặc định browser bỏ màu nền) */
  .print-keep-bg {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* Force màu trắng nền (bỏ background đậm của dark mode) */
  .print-white-bg {
    background: white !important;
    color: black !important;
  }
}
```

---

### 30.3 HTML Structure Pattern — Chuẩn Cho Mọi Print Template

```html
<!-- ═══════════════════════════════════════════════
     PRINT DOCUMENT — HTML Template Pattern
     Dùng cho: BBBG, Hợp đồng, Phiếu xuất/nhập...
═══════════════════════════════════════════════ -->

<!-- [1] Action bar — SCREEN ONLY -->
<div class="doc-action-bar screen-only">
  <div class="doc-action-bar__left">
    <span class="doc-status-badge doc-status-badge--draft">Bản nháp</span>
    <!-- hoặc: --pending / --signed / --approved -->
  </div>
  <div class="doc-action-bar__right">
    <button class="btn-secondary" onclick="requestResign()">Yêu cầu ký lại</button>
    <button class="btn-secondary" onclick="downloadPdf()">
      <icon>Download</icon> Tải PDF
    </button>
    <button class="btn-primary" onclick="window.print()">
      <icon>Printer</icon> In
    </button>
  </div>
</div>

<!-- [2] A4 Page wrapper — đây là vùng sẽ in ra -->
<div class="doc-page print-no-break" id="printable-area">

  <!-- [3] Document Header Block (xem Section 29.3) -->
  <div class="doc-header print-no-break">
    <!-- logo | company name | metadata -->
  </div>

  <!-- [4] Document body sections -->
  <section class="doc-section print-no-break">
    <h2 class="section-heading">I/ Thành phần tham dự:</h2>
    <!-- party info -->
  </section>

  <section class="doc-section">
    <h2 class="section-heading">II/ Nội dung bàn giao:</h2>
    <!-- table — dài có thể break qua trang -->
  </section>

  <!-- [5] Signature block — LUÔN print-no-break -->
  <div class="sig-block print-no-break">
    <!-- chữ ký bên giao | bên nhận -->
    <!-- screen-only: action buttons -->
    <!-- print-only: text trạng thái -->
  </div>

  <!-- [6] Page footer -->
  <footer class="doc-page-footer">
    <!-- mã TL | ghi chú | số trang -->
  </footer>

</div><!-- /#printable-area -->
```

---

### 30.4 Quy Tắc Ẩn/Hiện Element — Bảng Quyết Định

Dev nhìn vào bảng này để quyết định element nào cần class gì:

| Element | Screen | Print | Class cần dùng |
|---------|--------|-------|----------------|
| Nút "In tài liệu" | ✅ | ❌ | `screen-only` |
| Nút "Tải PDF" | ✅ | ❌ | `screen-only` |
| Nút "Yêu cầu ký lại" | ✅ | ❌ | `screen-only` |
| Nút "Lưu", "Hủy" | ✅ | ❌ | `screen-only` |
| Sidebar / Navigation | ✅ | ❌ | `screen-only` / `no-print` |
| Filter bar, Pagination | ✅ | ❌ | `no-print` |
| Tooltip, Popover | ✅ | ❌ | `no-print` |
| Status badge (text) | ✅ | ✅ | *(không class)* |
| Chữ ký image/SVG | ✅ | ✅ | *(không class)* |
| Badge "ĐÃ KÝ DIGITAL" | ✅ | ✅ | *(không class)* |
| "Dòng kẻ điền tên" | ❌ | ✅ | `print-only` |
| Số trang (dynamic) | ❌ | ✅ | `print-only` |
| Watermark "BẢN NHÁP" | ✅ (mờ) | ✅ | `print-keep-bg` |
| Box shadow card | ✅ | ❌ | override trong `@media print` |
| Màu nền header bảng #eee | ✅ | ✅ | `print-keep-bg` |

---

### 30.5 Document Header Block — Dev Implementation

#### Vấn đề thường gặp & fix

##### ❌ Lỗi 1: Mã tài liệu dài bị xuống dòng

```css
/* VẤN ĐỀ: mã "KTT-P.NSHC-QT01-F06" bị vỡ thành 2 dòng */
.dh-meta-value {
  font-size: 11pt; /* quá lớn */
  /* thiếu white-space: nowrap */
}

/* ✅ FIX */
.dh-meta-value {
  font-size: 9pt;          /* nhỏ hơn để fit */
  font-weight: bold;
  white-space: nowrap;     /* không xuống dòng */
  overflow: hidden;        /* tránh tràn ra ngoài cột */
  text-overflow: ellipsis; /* ... nếu vẫn không vừa */
}
```

##### ❌ Lỗi 2: Grid header không đều — logo quá to hoặc quá nhỏ

```css
/* ✅ Tỉ lệ cột chuẩn cho doc header */
.doc-header {
  display: grid;
  /* logo: 20-22% | company+docname: 40-42% | metadata: 36-38% */
  grid-template-columns: 21% 41% 38%;
  
  /* QUAN TRỌNG: border ngoài 1pt, border trong 0.5–0.75pt */
  border: 1pt solid #111;
}

/* Các cột con có border right để phân tách */
.dh-logo  { border-right: 1pt solid #111; }
.dh-title { border-right: 1pt solid #111; }
/* .dh-meta: không cần border-right vì là cột cuối */

/* Metadata rows: border-bottom trừ hàng cuối */
.dh-meta-row               { border-bottom: 1pt solid #111; }
.dh-meta-row:last-child    { border-bottom: none; }

/* Tỉ lệ label/value bên trong metadata */
.dh-meta-row {
  display: grid;
  grid-template-columns: 53% 47%; /* label | value */
}
.dh-meta-label { border-right: 1pt solid #111; }
```

##### ❌ Lỗi 3: Logo bị méo hoặc quá lớn

```css
/* ✅ Logo sizing chuẩn */
.doc-logo {
  max-width: 100%;
  max-height: 36pt;        /* giới hạn chiều cao */
  width: auto;
  height: auto;
  object-fit: contain;     /* giữ tỉ lệ, không crop */
  display: block;
}
```

#### Template header hoàn chỉnh (production-ready)

```html
<div class="doc-header">

  <!-- Cột 1: Logo (21%) -->
  <div class="dh-logo">
    <!-- Dùng img thật: -->
    <img src="/assets/logo.png"
         alt="{{ company.name }}"
         class="doc-logo">
    <p class="doc-tagline">{{ company.tagline }}</p>
    
    <!-- Fallback nếu không có logo: chỉ tên -->
    <!-- <span class="doc-logo-text">{{ company.short_name }}</span> -->
  </div>

  <!-- Cột 2: Tên công ty + Tên tài liệu (41%) -->
  <div class="dh-title">
    <div class="dh-company">{{ company.name }}</div>
    <div class="dh-docname">{{ document.title }}</div>
  </div>

  <!-- Cột 3: Metadata (38%) -->
  <div class="dh-meta">
    <div class="dh-meta-row">
      <span class="dh-meta-label">Mã số Tài liệu:</span>
      <span class="dh-meta-value">{{ document.code }}</span>
    </div>
    <div class="dh-meta-row">
      <span class="dh-meta-label">Phiên bản:</span>
      <span class="dh-meta-value">{{ document.version }}</span>
    </div>
    <div class="dh-meta-row">
      <span class="dh-meta-label">Ngày hiệu lực:</span>
      <span class="dh-meta-value">{{ document.effective_date }}</span>
    </div>
    <div class="dh-meta-row">
      <span class="dh-meta-label">Số trang:</span>
      <span class="dh-meta-value">{{ document.page_count }}</span>
    </div>
  </div>
</div>
```

---

### 30.6 Print Table — Dev Implementation

#### Quy tắc căn chỉnh cell — bảng tra nhanh

```css
/* ── Áp dụng cho từng td theo loại dữ liệu ─── */

/* STT — số thứ tự */
.col-stt {
  text-align: center;
  vertical-align: middle;
  width: 6%;
  white-space: nowrap;
}

/* Tên / Mô tả — text dài, multi-line */
.col-name, .col-desc {
  text-align: left;
  vertical-align: top;   /* ← LUÔN top cho text dài */
  width: 36%;
}

/* Trạng thái, Đơn vị, Mã — giá trị ngắn */
.col-status, .col-unit, .col-code {
  text-align: center;
  vertical-align: middle;
  white-space: nowrap;
}

/* Số lượng — số */
.col-qty {
  text-align: center;    /* qty: center */
  vertical-align: middle;
  width: 7%;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* Số tiền — luôn right */
.col-money {
  text-align: right;     /* ← số tiền LUÔN right */
  vertical-align: middle;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* Ngày tháng */
.col-date {
  text-align: center;
  vertical-align: middle;
  white-space: nowrap;
  width: 55pt;
}

/* Ghi chú — text tự do */
.col-note {
  text-align: left;
  vertical-align: top;   /* ← top vì có thể multi-line */
}

/* Chữ ký — cần đủ cao */
.col-signature {
  text-align: center;
  vertical-align: bottom; /* ← bottom để tên ở dưới vùng ký */
  height: 60pt;
}

/* ── Row total / tổng cộng ─────────────────── */
.row-total td {
  font-weight: bold;
  border-top: 1pt solid #000; /* đường đậm hơn trước total */
  background: #f5f5f5;
}
```

#### Lỗi thường gặp với print table

##### ❌ Lỗi 1: Header không lặp lại khi sang trang mới

```css
/* ✅ FIX: BẮT BUỘC cho table có thể dài qua nhiều trang */
.print-table thead {
  display: table-header-group; /* lặp header mỗi trang */
}

/* ❌ SAI: thead { display: none } hoặc không set gì */
```

##### ❌ Lỗi 2: Row bị cắt ngang trang

```css
/* ✅ FIX: tránh cắt row ở giữa */
.print-table tr {
  page-break-inside: avoid;
  break-inside: avoid;
}

/* Nhưng cho phép break sau ít nhất 3 row
   (không thể giữ tất cả rows trên 1 trang) */
.print-table tbody tr:nth-child(n+4) {
  page-break-inside: auto;
}
```

##### ❌ Lỗi 3: Màu nền header bảng mất khi in

```css
/* ✅ FIX: force giữ màu nền */
.print-table thead tr {
  background-color: #eeeeee;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

/* Áp dụng toàn bộ document một lần */
@media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
```

##### ❌ Lỗi 4: Cột % bị sai tỉ lệ khi in

```css
/* ✅ FIX: dùng % cho tất cả cột, tổng = 100% */
/* Ví dụ BBBG: 6 + 36 + 10 + 7 + 41 = 100% */
.print-table { table-layout: fixed; width: 100%; }
/* table-layout: fixed buộc browser tôn trọng width % */
```

---

### 30.7 Signature Block — Dev Implementation

#### Pattern đúng: tách screen-only vs print

```html
<table class="sig-table print-no-break">
  <tr>

    <!-- Bên Giao -->
    <td class="sig-cell">
      <p class="sig-role-title">CHỮ KÝ BÊN GIAO</p>
      <p class="sig-date-line">Ngày ___ tháng ___ năm ____</p>

      <!-- Vùng ký tay: đủ cao 50–60pt -->
      <div class="sig-space">

        <!-- CASE 1: Chưa có chữ ký — trống để ký tay -->
        <!-- (không cần element gì, chỉ cần height) -->

        <!-- CASE 2: System-confirmed (không cần ký tay) -->
        <div class="sig-system-stamp screen-only">
          <!-- Hiện trên screen: badge tròn -->
          <div class="sig-stamp-circle">
            <span>ĐÃ XÁC NHẬN</span>
            <span>HỆ THỐNG</span>
            <span>{{ confirmed_date }}</span>
          </div>
        </div>
        <div class="sig-system-stamp print-only">
          <!-- Khi in: chỉ text gọn -->
          <p class="sig-system-text">
            (Đã xác nhận bởi hệ thống ngày {{ confirmed_date }})
          </p>
        </div>

      </div>

      <p class="sig-name-line">{{ side_a.signer_name }}</p>
    </td>

    <!-- Bên Nhận -->
    <td class="sig-cell">
      <p class="sig-role-title">CHỮ KÝ BÊN NHẬN</p>
      <p class="sig-date-line">{{ signed_date_display }}</p>

      <div class="sig-space">

        <!-- CASE 3: Đã có digital signature -->
        <!-- Hiển thị cả screen lẫn print -->
        {% if side_b.has_digital_sig %}
          <div class="sig-digital-block">
            <!-- Hình chữ ký (SVG hoặc img) -->
            <img src="{{ side_b.sig_image_url }}"
                 alt="Chữ ký {{ side_b.signer_name }}"
                 class="sig-img">

            <!-- Badge text — hiển thị cả 2 mode -->
            <span class="sig-digital-badge">
              ✓ ĐÃ KÝ DIGITAL {{ side_b.signed_at }}
            </span>

            <!-- Nút action — CHỈ screen, ẩn khi in -->
            <div class="screen-only sig-actions">
              <button onclick="requestResign('{{ side_b.signer_id }}')">
                Yêu cầu ký lại
              </button>
            </div>
          </div>

        {% else %}
          <!-- Chưa ký: hiện trên screen trạng thái chờ -->
          <div class="sig-pending screen-only">
            <span class="sig-pending-badge">Chờ ký...</span>
            <button onclick="sendSignRequest('{{ side_b.signer_id }}')">
              Gửi yêu cầu ký
            </button>
          </div>
          <!-- Khi in: dòng kẻ trống để ký tay -->
          <div class="sig-blank-line print-only"></div>
        {% endif %}

      </div>

      <p class="sig-name-line">{{ side_b.signer_name }}</p>
      {% if side_b.title %}<p class="sig-hint">{{ side_b.title }}</p>{% endif %}
    </td>

  </tr>
</table>
```

#### CSS signature block

```css
/* ── Signature table ────────────────────────── */
.sig-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 14pt;
}

.sig-cell {
  border: 0.5pt solid #aaa;
  text-align: center;
  padding: 5pt 10pt 8pt;
  width: 50%;
  vertical-align: top;
}

.sig-role-title {
  font-size: 11pt;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.sig-date-line {
  font-size: 10pt;
  font-style: italic;
  color: #555;
  margin: 2pt 0;
}

/* Vùng ký — đủ cao để ký tay hoặc hiện digital sig */
.sig-space {
  min-height: 52pt;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 4pt;
}

/* Dòng kẻ trống (print only — chỗ ký tay) */
.sig-blank-line {
  width: 70%;
  height: 1pt;
  border-bottom: 0.75pt solid #333;
  display: block;
  margin: 0 auto;
}

/* Badge digital */
.sig-digital-badge {
  display: inline-flex;
  align-items: center;
  gap: 3pt;
  font-size: 8.5pt;
  font-weight: bold;
  color: #166534;
  background: #dcfce7;
  border: 0.5pt solid #86efac;
  border-radius: 3pt;
  padding: 2pt 6pt;
  font-family: -apple-system, 'Segoe UI', sans-serif;
  /* ✅ Hiển thị cả screen lẫn print */
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

/* Badge chờ ký (screen only) */
.sig-pending-badge {
  font-size: 9pt;
  color: #92400e;
  background: #fef3c7;
  border: 0.5pt solid #fcd34d;
  border-radius: 3pt;
  padding: 2pt 6pt;
}

/* Tên người ký */
.sig-name-line {
  font-size: 11pt;
  font-weight: bold;
  color: #111;
  margin-top: 4pt;
  display: block;
}

.sig-hint {
  font-size: 9pt;
  font-style: italic;
  color: #666;
  margin-top: 1pt;
}

/* ── System stamp (bên giao tự động confirm) ── */
.sig-system-stamp {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2pt;
}

.sig-stamp-circle {
  width: 56pt;
  height: 56pt;
  border: 2pt solid #1d4ed8;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1pt;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.sig-stamp-circle span {
  font-size: 7pt;
  font-weight: bold;
  color: #1d4ed8;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  line-height: 1.1;
}

/* Khi in: dùng text thay stamp SVG */
.sig-system-text {
  font-size: 9pt;
  font-style: italic;
  color: #555;
  margin: 0;
}
```

---

### 30.8 Xuất PDF — 3 Phương Pháp

#### Method 1: Browser Print Dialog (đơn giản nhất)

```javascript
// Gọi trực tiếp, browser xử lý toàn bộ
function printDocument() {
  window.print();
}

// Tùy chọn: ẩn elements khác trước khi print
function printDocumentClean() {
  // Không cần — @media print đã xử lý
  window.print();
}
```

**Ưu**: Zero dependency, không cần server.  
**Nhược**: User phải chọn "Save as PDF" thủ công. Không control được tên file.

---

#### Method 2: html2canvas + jsPDF (client-side, có control)

```javascript
// npm install html2canvas jspdf
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

async function downloadPdf(documentId) {
  const element = document.getElementById('printable-area');
  
  // Tạm thời ẩn screen-only elements
  const screenOnlyEls = element.querySelectorAll('.screen-only');
  screenOnlyEls.forEach(el => el.style.display = 'none');

  try {
    const canvas = await html2canvas(element, {
      scale: 2,             // 2x resolution cho chất lượng in
      useCORS: true,        // allow cross-origin images (logo)
      logging: false,
      backgroundColor: '#ffffff',
      // Kích thước A4 ở 96dpi
      width: element.scrollWidth,
      windowWidth: element.scrollWidth,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth  = pdf.internal.pageSize.getWidth();   // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight();  // 297mm
    const imgWidth   = pageWidth;
    const imgHeight  = (canvas.height * pageWidth) / canvas.width;

    // Single page
    if (imgHeight <= pageHeight) {
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.95),
                   'JPEG', 0, 0, imgWidth, imgHeight);
    } else {
      // Multi-page: tự động cắt
      let position = 0;
      while (position < imgHeight) {
        if (position > 0) pdf.addPage();
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.95),
                     'JPEG', 0, -position, imgWidth, imgHeight);
        position += pageHeight;
      }
    }

    // Tên file: BBBG_LeThiKimYen_11-11-2025.pdf
    pdf.save(`BBBG_${documentId}.pdf`);

  } finally {
    // Restore screen-only elements
    screenOnlyEls.forEach(el => el.style.display = '');
  }
}
```

**Ưu**: Chạy client-side, control tên file, không cần server.  
**Nhược**: Font có thể bị rasterized (không searchable text). Chất lượng phụ thuộc scale.

---

#### Method 3: Puppeteer / Server-side PDF (chất lượng cao nhất)

```javascript
// ── SERVER: Node.js + Puppeteer ──────────────────
// npm install puppeteer

const puppeteer = require('puppeteer');

async function generatePdf(htmlContent, outputPath) {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    
    // Set content (hoặc goto URL)
    await page.setContent(htmlContent, {
      waitUntil: 'networkidle0', // chờ tất cả assets load
    });

    // Inject print media query override
    await page.emulateMediaType('print');

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,  // giữ màu nền
      margin: {
        top:    '20mm',
        bottom: '20mm',
        left:   '28mm',   // lề trái đóng gáy
        right:  '18mm',
      },
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-size:9pt; color:#888; width:100%;
                    display:flex; justify-content:space-between;
                    padding: 0 18mm; font-family: Times New Roman;">
          <span>Mã TL: KTT-P.NSHC-QT01-F06</span>
          <span></span>
        </div>`,
      footerTemplate: `
        <div style="font-size:9pt; color:#888; width:100%;
                    display:flex; justify-content:space-between;
                    padding: 0 18mm; font-family: Times New Roman;">
          <span>Tài liệu nội bộ</span>
          <span>Trang <span class="pageNumber"></span> / <span class="totalPages"></span></span>
        </div>`,
    });

    require('fs').writeFileSync(outputPath, pdf);
    return pdf;

  } finally {
    await browser.close();
  }
}
```

```javascript
// ── API Endpoint (Express) ────────────────────────
app.post('/api/documents/:id/export-pdf', async (req, res) => {
  const doc = await Document.findById(req.params.id);
  
  // Render HTML template với data
  const html = await renderTemplate('bbbg', {
    document: doc,
    company:  await Company.findById(doc.company_id),
    // Truyền flag: đây là print mode — template ẩn screen-only
    printMode: true,
  });

  const pdfBuffer = await generatePdf(html, null); // null = return buffer

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition',
    `attachment; filename="BBBG_${doc.code}_${doc.date}.pdf"`);
  res.send(pdfBuffer);
});
```

**Ưu**: Chất lượng cao, searchable text, server kiểm soát hoàn toàn.  
**Nhược**: Cần Node.js server, Puppeteer ~300MB.

#### Bảng so sánh 3 phương pháp

| | `window.print()` | html2canvas + jsPDF | Puppeteer |
|--|--|--|--|
| **Setup** | Zero | npm install | Server + npm |
| **Control tên file** | ❌ | ✅ | ✅ |
| **Text searchable trong PDF** | ✅ | ❌ (image) | ✅ |
| **Font chính xác** | ✅ | Phụ thuộc | ✅ |
| **Multi-page tự động** | ✅ | Manual | ✅ |
| **Production recommend** | Đơn giản | Trung bình | ✅ Tốt nhất |

---

### 30.9 Template Rendering — Data Binding Pattern

#### React component (Vite / Next.js)

```tsx
// PrintDocument.tsx
interface PrintDocProps {
  document:  DocumentData;
  company:   CompanyData;
  printMode?: boolean; // true khi render để xuất PDF (ẩn screen-only)
}

export function PrintDocument({ document, company, printMode = false }: PrintDocProps) {
  return (
    <div className="doc-page">

      {/* Action bar — ẩn khi printMode hoặc @media print */}
      {!printMode && (
        <div className="doc-action-bar screen-only">
          <button onClick={() => window.print()}>🖨️ In</button>
          <button onClick={() => downloadPdf(document.id)}>⬇ PDF</button>
        </div>
      )}

      {/* Document Header */}
      <DocHeader
        company={company}
        code={document.code}
        version={document.version}
        effectiveDate={document.effective_date}
        pageCount={document.page_count}
      />

      {/* Sections */}
      <PartySection parties={document.parties} />
      <AssetTable   assets={document.assets} />

      {/* Signature block */}
      <SignatureBlock
        sideA={document.side_a}
        sideB={document.side_b}
        printMode={printMode}
      />

      <DocFooter code={document.code} version={document.version} />
    </div>
  );
}

// SignatureBlock.tsx — xử lý đúng screen vs print
function SignatureBlock({ sideA, sideB, printMode }) {
  return (
    <table className="sig-table print-no-break">
      <tbody>
        <tr>
          {/* Side A */}
          <td className="sig-cell">
            <p className="sig-role-title">CHỮ KÝ BÊN GIAO</p>
            <div className="sig-space">
              {sideA.isSystemConfirmed ? (
                <>
                  {/* Screen: stamp tròn */}
                  {!printMode && (
                    <div className="screen-only sig-stamp-circle">
                      <span>ĐÃ XÁC NHẬN HỆ THỐNG</span>
                      <span>{sideA.confirmedAt}</span>
                    </div>
                  )}
                  {/* Print: text gọn */}
                  <p className={printMode ? '' : 'print-only'}>
                    (Đã xác nhận bởi hệ thống)
                  </p>
                </>
              ) : (
                /* Chưa confirm: trống để ký tay */
                <div className="sig-blank-line print-only" />
              )}
            </div>
            <span className="sig-name-line">{sideA.signerName}</span>
          </td>

          {/* Side B */}
          <td className="sig-cell">
            <p className="sig-role-title">CHỮ KÝ BÊN NHẬN</p>
            <div className="sig-space">
              {sideB.hasSigned ? (
                <div className="sig-digital-block">
                  {sideB.sigImage && (
                    <img src={sideB.sigImage} className="sig-img" alt="" />
                  )}
                  {/* Badge — hiển thị cả hai mode */}
                  <span className="sig-digital-badge">
                    ✓ ĐÃ KÝ DIGITAL {sideB.signedAt}
                  </span>
                  {/* "Yêu cầu ký lại" — CHỈ screen */}
                  {!printMode && (
                    <button className="screen-only btn-resign"
                            onClick={() => requestResign(sideB.signerId)}>
                      Yêu cầu ký lại
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {!printMode && (
                    <div className="screen-only sig-pending">
                      <span className="sig-pending-badge">Chờ ký...</span>
                    </div>
                  )}
                  <div className="sig-blank-line print-only" />
                </>
              )}
            </div>
            <span className="sig-name-line">{sideB.signerName}</span>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
```

---

### 30.10 Checklist Dev — Trước Khi Merge

#### Print template mới / chỉnh sửa

```
SETUP
  [ ] @page với margin đúng (trái 28–30mm, còn lại 18–20mm)
  [ ] font-family: 'Times New Roman' hoặc Arial (đã thống nhất với designer)
  [ ] font-size: 11–12pt (không dùng px trong print styles)
  [ ] * { print-color-adjust: exact } để giữ màu nền

HEADER BLOCK
  [ ] Grid 3 cột: 21% | 41% | 38%
  [ ] Mã tài liệu dài: white-space: nowrap + font-size ≤ 9.5pt
  [ ] Logo: max-height: 36pt, object-fit: contain
  [ ] Border ngoài 1pt, border trong 0.5–0.75pt
  [ ] Metadata label/value: grid 53%/47%, border-right phân tách

TABLE
  [ ] thead { display: table-header-group } — lặp header mỗi trang
  [ ] table-layout: fixed — cột đúng tỉ lệ %
  [ ] STT: center/middle | Text dài: left/TOP | Số tiền: right/middle
  [ ] tr { page-break-inside: avoid } — tránh cắt row ngang trang
  [ ] Màu nền thead có print-color-adjust: exact
  [ ] Row height: min 18pt (tránh quá nhỏ không đọc được)
  [ ] Data truyền vào print template = data đã sort/filter từ screen (STT đã re-index)
  [ ] Sort/filter controls (.sort-icon, .col-filter-btn) ẩn bởi @media print { display: none }
  [ ] Dòng "Cộng/Tổng" luôn là dòng cuối, không bị ảnh hưởng bởi sort

SIGNATURE BLOCK
  [ ] sig-table: print-no-break (không vỡ trang)
  [ ] Vùng ký: min-height 52pt
  [ ] "Yêu cầu ký lại" button: class screen-only
  [ ] Badge "ĐÃ KÝ DIGITAL": không screen-only (hiển thị cả khi in)
  [ ] Dòng kẻ trống để ký tay: class print-only
  [ ] Tên người ký: hiển thị cả hai mode

SCREEN vs PRINT TOGGLE
  [ ] Tất cả action buttons (Print, Download, Send): screen-only
  [ ] Navigation, sidebar, filter bar: no-print
  [ ] Box shadow card: override = none trong @media print
  [ ] Background đậm: override = white trong @media print

TEST IN BROWSER
  [ ] Chrome: Ctrl+P → Save as PDF → kiểm tra layout
  [ ] Chọn "Background graphics" ON để thấy màu nền
  [ ] Test với nội dung dài (> 1 trang): header bảng có lặp không?
  [ ] Test không có dữ liệu (empty state)
  [ ] Zoom browser 90%: header block còn đẹp không?

TEST PDF EXPORT (nếu dùng Puppeteer)
  [ ] Font load đúng (không bị fallback)
  [ ] Hình ảnh/logo hiển thị (CORS headers OK)
  [ ] Header/footer mỗi trang đúng vị trí
  [ ] Số trang đúng
  [ ] Tên file đúng convention: DOCTYPE_Name_DDMMYYYY.pdf
```

---

### 30.11 Common Bugs — Bảng Lỗi & Fix Nhanh

| Bug | Nguyên nhân | Fix |
|-----|-------------|-----|
| Mã TL bị xuống dòng | font quá lớn / thiếu `white-space` | `font-size: 9pt` + `white-space: nowrap` |
| Header bảng không lặp trang 2 | Thiếu `display: table-header-group` | Set trên `thead` |
| Màu nền header bảng mất | Browser strip background | `print-color-adjust: exact` |
| UI button xuất hiện khi in | Thiếu `screen-only` class | Thêm `.screen-only` + `@media print { display: none }` |
| Row bị cắt ngang trang | Thiếu `page-break-inside: avoid` | Set trên `tr` |
| Logo bị méo | Không set `object-fit: contain` | `max-height: 36pt; object-fit: contain` |
| Cột bảng sai tỉ lệ | Thiếu `table-layout: fixed` | `table-layout: fixed; width: 100%` |
| Chữ ký block vỡ trang | Thiếu `print-no-break` | `page-break-inside: avoid` trên `.sig-table` |
| Border bảng không hiện khi in | `border-collapse` conflict | `border-collapse: collapse` + `border` trực tiếp trên `td/th` |
| Font bị rasterized (jsPDF) | html2canvas chụp ảnh | Dùng Puppeteer nếu cần searchable text |
| Số trang sai | `counter(pages)` không hỗ trợ | Dùng Puppeteer `totalPages` hoặc tính thủ công |
| Lề không đúng khi user in | `@page margin` bị override bởi browser | Hướng dẫn user tắt "Custom margins" trong print dialog |

---

### 30.12 File Naming Convention — Tên File PDF Xuất Ra

```
Chuẩn: {DOCTYPE}_{SubjectName}_{DDMMYYYY}.pdf

Ví dụ:
  BBBG_LeThiKimYen_11112025.pdf        ← Biên bản bàn giao
  HDLD_NguyenVanA_01012025.pdf         ← Hợp đồng lao động
  PXKHO_PX-0042_15032025.pdf           ← Phiếu xuất kho
  BC_DoanhThuThang3_31032025.pdf       ← Báo cáo

Code sinh tên file:
const fileName = [
  doc.type_code,                       // "BBBG"
  doc.subject_name.replace(/\s+/g,''), // "LeThiKimYen"
  format(doc.date, 'ddMMyyyy'),        // "11112025"
].join('_') + '.pdf';
```

---

**Version**: 2.4 — Global Search = SearchDropdown (apply for all)  
**Section mới**: 34 (Global Rule: Search Box = SearchDropdown)  
**Cập nhật**: Section 10.2 (search input → SearchSelect), Section 33.3/33.4/33.6 (dropdown suggest), CẬP NHẬT 10.2 Filter Bar CSS  
**Áp dụng kèm**: Section 25 (SearchSelect engine), Section 29–30 (Print), Section 31–33 (Sort/Filter/Master-Detail)

---

## 34. Global Rule — Search Box = SearchDropdown (Áp Dụng Toàn Hệ Thống)

> **Quy tắc bắt buộc toàn hệ thống**: Mọi ô tìm kiếm (`Search`, `Tìm kiếm`, `Tìm...`) ở bất kỳ đâu trong ứng dụng **PHẢI có dropdown suggest**. Không được dùng `<input type="search">` thuần hoặc `<input type="text">` thuần cho chức năng tìm kiếm.

---

### 34.1 Nguyên Tắc

```
❌ KHÔNG BAO GIỜ dùng:
   <input type="search" placeholder="Tìm kiếm...">
   <input type="text" placeholder="Nhập để tìm...">
   → Người dùng gõ xong không biết có kết quả không
   → Không có feedback, không có gợi ý, phải bấm Enter mù quáng

✅ LUÔN LUÔN dùng:
   SearchSelect (Section 25) hoặc SearchDropdown (Section 34.3)
   → Gợi ý ngay khi gõ ≥ 1 ký tự
   → Người dùng thấy kết quả trước khi xác nhận
   → Có thể dùng chuột/bàn phím để chọn gợi ý
```

---

### 34.2 Phân Loại Search Box Trong Hệ Thống

| Vị trí | Kiểu data | Component | Ref |
|--------|-----------|-----------|-----|
| Filter bar — tìm entity (mã, tên) | Async từ API | SearchSelect async | Sec 25, 34.3 |
| Filter bar — dropdown chọn giá trị | Static / DB | SearchSelect single/multi | Sec 25 |
| Master pane — tìm record | Async từ API | SearchSelect async | Sec 33.3, 34.3 |
| Sub-table — tìm trong danh sách đang hiển thị | Local data | SearchDropdown local | Sec 34.4 |
| Form field — chọn khách hàng/sản phẩm | Async từ API | SearchSelect async | Sec 25.6 |
| Global search (header nav) | Async, đa loại | SearchDropdown grouped | Sec 34.5 |
| Column filter dropdown | Local data | Column filter (Sec 32) | Sec 32 |

---

### 34.3 SearchDropdown Async — Dành Cho Filter Bar & Master Pane

Là **SearchSelect (Section 25) ở chế độ search-bar**: trigger trông như input, dropdown xuất hiện khi gõ.

```
Trigger (trông như input):
┌──────────────────────────────────────┐
│ 🔍  Tìm mã phiếu, tên khách hàng... │
└──────────────────────────────────────┘

Khi gõ "KYO":
┌──────────────────────────────────────┐
│ 🔍  KYO                          ×  │  ← clear button
├──────────────────────────────────────┤
│ 🔍  Tìm "KYO" trong tất cả (Enter)  │  ← full-text search option
├──────────────────────────────────────┤
│  KYO SC 203                          │  ← suggest từ API
│  KYO SC 205                          │
│  KYO SC 207                          │
├──────────────────────────────────────┤
│  Mã phiếu: PXK-KYO-001              │  ← grouped nếu cần
└──────────────────────────────────────┘
```

**Behaviour**:
- Gõ ≥ 1 ký tự → gọi API suggest (debounce 200ms)
- Hiển thị tối đa 8–10 gợi ý
- Dòng đầu tiên luôn là "Tìm `{query}` trong tất cả" → full-text search
- Chọn gợi ý → filter ngay lập tức
- Chọn "Tìm trong tất cả" / bấm Enter → search full-text
- Xóa text → reset filter, đóng dropdown
- `Escape` → đóng dropdown, giữ nguyên text

**API endpoint suggest**:
```javascript
// GET /api/{entity}/suggest?q=KYO&limit=8
// Response:
{
  "items": [
    { "id": "...", "label": "KYO SC 203", "meta": "Cái — Kho A" },
    { "id": "...", "label": "KYO SC 205", "meta": "Cái — Kho B" }
  ]
}

// Init trong JS:
new SearchSelect(document.getElementById('master-search'), {
  mode:      'search-bar',          // trigger trông như input
  url:       '/api/phieu-xuat/suggest',
  minChars:  1,
  debounce:  200,
  maxItems:  8,
  onSelect(item) {
    if (item.id === '__fulltext__') {
      filterByText(item.query);     // full-text search
    } else {
      filterByEntity(item.id);      // filter theo entity cụ thể
    }
  }
});
```

---

### 34.4 SearchDropdown Local — Dành Cho Sub-Table

Khi data đã có sẵn trên client (bảng detail, danh sách nhỏ), dùng local filter thay vì gọi API:

```
┌──────────────────────────────────────┐
│ 🔍  Tìm tên hàng...              ×  │
├──────────────────────────────────────┤
│  TAKA răng B58                       │  ← suggest từ data local
│  TAKA răng B59                       │
│  TAKA trơn B58                       │
└──────────────────────────────────────┘
```

**Behaviour**:
- Suggest từ `currentData` đang hiển thị (không gọi API)
- Gõ ≥ 1 ký tự → filter suggest theo `String.includes()` hoặc fuzzy
- Chọn gợi ý → scroll table đến row đó + highlight
- Không cần "Tìm trong tất cả" (data đã đủ)
- Debounce 100ms (local, nhanh hơn async)

```javascript
new SearchSelect(document.getElementById('subtable-search'), {
  mode:     'search-bar',
  data:     currentRows.map(r => ({ id: r.id, label: r.ten_hang })),
  minChars: 1,
  debounce: 100,
  onSelect(item) {
    scrollToRow(item.id);
    highlightRow(item.id);
  }
});
```

---

### 34.5 SearchDropdown Grouped — Global Search (Header)

Dùng cho ô tìm kiếm toàn ứng dụng ở header, gợi ý đa loại:

```
┌─────────────────────────────────────────────┐
│ 🔍  tiệm sắt                            ×  │
├─────────────────────────────────────────────┤
│ PHIẾU XUẤT KHO                              │  ← group header
│   PXK-001 — Tiệm Sắt Phúc Oanh  20/3/2026  │
│   PXK-015 — Tiệm Sắt Minh Đức   18/3/2026  │
├─────────────────────────────────────────────┤
│ KHÁCH HÀNG                                  │  ← group header
│   Tiệm Sắt Phúc Oanh — Vĩnh Long           │
│   Tiệm Sắt Bảo An — Cần Thơ                │
├─────────────────────────────────────────────┤
│ 🔍  Xem tất cả kết quả cho "tiệm sắt"      │
└─────────────────────────────────────────────┘
```

---

### 34.6 Anatomy Đầy Đủ — SearchDropdown

```
[Trigger / Input area]
  ├── Icon kính lúp (trái)
  ├── Text input / placeholder
  ├── Loading spinner (khi đang fetch)
  └── Clear button × (khi có text)

[Dropdown]
  ├── [Dòng full-text search] ← luôn là option đầu tiên (async mode)
  ├── [Group header] ← optional
  ├── [Suggest items]
  │     ├── Primary label (bold, highlight query term)
  │     └── Meta / secondary info (màu nhạt)
  ├── [Divider]
  ├── [More results...] ← nếu > maxItems
  └── [Empty state] ← khi không có kết quả
```

---

### 34.7 Empty State — Khi Không Có Gợi Ý

```
┌──────────────────────────────────────┐
│ 🔍  xyz123                       ×  │
├──────────────────────────────────────┤
│  🔍  Tìm "xyz123" trong tất cả      │
│                                      │
│  Không tìm thấy gợi ý nào           │
│  Thử từ khóa khác hoặc bấm Enter    │
└──────────────────────────────────────┘
```

- Không ẩn dropdown khi không có kết quả — vẫn show dòng full-text search
- Không hiển thị thông báo lỗi — chỉ "Không tìm thấy gợi ý nào"

---

### 34.8 Accessibility — SearchDropdown

```html
<div class="search-select search-select--search-bar"
     role="combobox"
     aria-expanded="false"
     aria-haspopup="listbox"
     aria-owns="search-dropdown-list">

  <input type="text"
         role="searchbox"
         aria-autocomplete="list"
         aria-controls="search-dropdown-list"
         aria-activedescendant=""   <!-- ID của option đang focus -->
         placeholder="Tìm mã phiếu, tên khách hàng...">

  <ul id="search-dropdown-list"
      role="listbox"
      aria-label="Gợi ý tìm kiếm">
    <li role="option" id="opt-1" aria-selected="false">KYO SC 203</li>
    <li role="option" id="opt-2" aria-selected="false">KYO SC 205</li>
  </ul>
</div>
```

**Keyboard**:
| Phím | Hành động |
|------|-----------|
| Gõ ký tự | Mở dropdown, fetch suggest |
| `↓` | Focus item đầu tiên trong dropdown |
| `↑` / `↓` | Di chuyển giữa items |
| `Enter` | Chọn item đang focus / full-text search |
| `Escape` | Đóng dropdown, trả focus về input |
| `Tab` | Đóng dropdown, chuyển focus ra ngoài |

---

### 34.9 Checklist — SearchDropdown (Áp Dụng Cho Mọi Search Box)

```
CHUNG (tất cả search box)
  [ ] Dùng SearchSelect component (Section 25) — KHÔNG dùng <input> thuần
  [ ] Trigger trông như input (search-bar mode): icon 🔍 bên trái, clear × bên phải
  [ ] Dropdown xuất hiện khi gõ ≥ 1 ký tự
  [ ] Debounce: 200ms (async), 100ms (local)
  [ ] Tối đa 8–10 gợi ý trong dropdown
  [ ] Highlight query term trong suggest label
  [ ] Clear button × xóa text và reset filter
  [ ] Empty state: vẫn show dropdown với "Không tìm thấy gợi ý"

ASYNC (filter bar, master pane, form)
  [ ] Dòng đầu tiên: "Tìm `{query}` trong tất cả" → full-text search
  [ ] Loading spinner khi đang fetch
  [ ] API endpoint /suggest?q= trả về { id, label, meta }
  [ ] Chọn suggest → filter ngay, không cần Enter

LOCAL (sub-table, danh sách nhỏ)
  [ ] Filter từ data đang có trên client (không gọi API)
  [ ] Chọn suggest → scroll + highlight row tương ứng

ACCESSIBILITY
  [ ] role="combobox" + aria-expanded + aria-haspopup="listbox"
  [ ] role="searchbox" trên input
  [ ] role="listbox" + role="option" trên dropdown
  [ ] aria-activedescendant cập nhật khi navigate bằng bàn phím
  [ ] Keyboard: ↑↓ navigate, Enter chọn, Escape đóng

KHÔNG ĐƯỢC LÀM
  [ ] ❌ <input type="search"> thuần cho chức năng tìm kiếm
  [ ] ❌ <select> native khi list > 5 items hoặc data từ DB
  [ ] ❌ Chỉ submit khi bấm Enter mà không có feedback gợi ý
  [ ] ❌ Dropdown không có empty state (ẩn hẳn khi không có kết quả)
```

---

## 31. Table Sort — Sắp Xếp Cột Bảng

> **Phạm vi**: Áp dụng cho **screen UI** (danh sách, grid). Thứ tự sort trên screen **được giữ nguyên khi in** — phiếu in phản ánh đúng thứ tự user đã sắp xếp trước khi bấm In/Xuất PDF. Xem thêm **Section 31.7** (Sort → Print Flow).

### 31.1 Khi Nào Dùng Sort

| Tình huống | Có Sort? | Ghi chú |
|------------|----------|---------|
| Danh sách ≥ 10 dòng | ✅ | Cần sort để tìm nhanh |
| Bảng in / PDF template | ✅* | Sort xảy ra ở **screen UI trước khi in** — phiếu in giữ nguyên thứ tự đã sort. Không có sort controls trên phiếu in |
| Bảng detail (sub-table) | Tuỳ | Nếu ≥ 8 dòng thì nên có |
| Bảng master (danh mục) | ✅ | Luôn cần sort |
| Bảng summary / tổng hợp | ❌ | Thứ tự có ý nghĩa nghiệp vụ, không nên sort |

---

### 31.2 Sort Indicator — Thiết Kế Icon

#### Trạng Thái Sort Header

```
┌──────────────────────────────────────────────────────┐
│  STT │   Tên Hàng  ↕  │  DVT  │  Số Lượng ↑  │ ... │
│      │             │       │               │     │
│      (neutral)    │       (ascending)     │     │
└──────────────────────────────────────────────────────┘
```

| State | Icon | CSS class | Aria |
|-------|------|-----------|------|
| Không sort (mặc định) | ↕ (cả 2 chiều mờ) | `.sort-none` | `aria-sort="none"` |
| Tăng dần (A→Z / 1→9) | ↑ (đậm lên, xuống mờ) | `.sort-asc` | `aria-sort="ascending"` |
| Giảm dần (Z→A / 9→1) | ↓ (xuống đậm, lên mờ) | `.sort-desc` | `aria-sort="descending"` |

#### Click Cycle
```
none → asc → desc → none → ...
```

---

### 31.3 HTML Markup — Sortable Table Header

```html
<table class="data-table sortable">
  <thead>
    <tr>
      <!-- Cột không sort được: không có class sortable-col -->
      <th class="col-stt">STT</th>

      <!-- Cột sort được -->
      <th class="col-name sortable-col sort-none"
          role="columnheader"
          aria-sort="none"
          tabindex="0"
          data-col="ten_hang"
          onclick="sortTable('ten_hang')"
          onkeydown="if(event.key==='Enter'||event.key===' ')sortTable('ten_hang')">
        <div class="th-inner">
          <span class="th-label">Tên Hàng</span>
          <span class="sort-icon" aria-hidden="true">
            <svg class="sort-arrow sort-arrow--up" ...>↑</svg>
            <svg class="sort-arrow sort-arrow--down" ...>↓</svg>
          </span>
        </div>
      </th>

      <th class="col-qty sortable-col sort-asc"
          aria-sort="ascending"
          data-col="so_luong">
        <div class="th-inner">
          <span class="th-label">Số lượng</span>
          <span class="sort-icon" aria-hidden="true">...</span>
        </div>
      </th>
    </tr>
  </thead>
  <tbody>...</tbody>
</table>
```

---

### 31.4 CSS — Sort Styles

```css
/* ── Sortable header ── */
.sortable-col {
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.sortable-col:hover {
  background: var(--bg-subtle); /* #f9fafb */
}

.sortable-col:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

/* Inner layout: label + icon side-by-side */
.th-inner {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Sort icon container: stack 2 arrows */
.sort-icon {
  display: flex;
  flex-direction: column;
  gap: 1px;
  opacity: 0.35; /* default: mờ */
  transition: opacity 150ms ease;
}

.sortable-col:hover .sort-icon {
  opacity: 0.6;
}

/* State: sort-none — cả 2 mờ */
.sort-none .sort-icon {
  opacity: 0.35;
}

/* State: sort-asc — arrow up đậm, down mờ */
.sort-asc .sort-icon {
  opacity: 1;
}
.sort-asc .sort-arrow--down {
  opacity: 0.25;
}

/* State: sort-desc — arrow down đậm, up mờ */
.sort-desc .sort-icon {
  opacity: 1;
}
.sort-desc .sort-arrow--up {
  opacity: 0.25;
}

/* Arrow sizing */
.sort-arrow {
  width: 10px;
  height: 8px;
  fill: var(--text-secondary);
}
```

---

### 31.5 JavaScript — Sort Logic

```javascript
// State
let sortState = { col: null, dir: 'none' }; // dir: 'asc'|'desc'|'none'

function sortTable(col) {
  // Cycle direction
  if (sortState.col === col) {
    sortState.dir = { none: 'asc', asc: 'desc', desc: 'none' }[sortState.dir];
  } else {
    sortState.col = col;
    sortState.dir = 'asc';
  }

  // Update header classes & aria
  document.querySelectorAll('.sortable-col').forEach(th => {
    const isActive = th.dataset.col === col && sortState.dir !== 'none';
    th.classList.remove('sort-asc', 'sort-desc', 'sort-none');
    if (isActive) {
      th.classList.add(`sort-${sortState.dir}`);
      th.setAttribute('aria-sort', sortState.dir === 'asc' ? 'ascending' : 'descending');
    } else {
      th.classList.add('sort-none');
      th.setAttribute('aria-sort', 'none');
    }
  });

  // Sort data
  if (sortState.dir === 'none') {
    renderTable(originalData); // restore
    return;
  }

  const sorted = [...currentData].sort((a, b) => {
    const va = a[col], vb = b[col];
    // Number sort
    if (typeof va === 'number') {
      return sortState.dir === 'asc' ? va - vb : vb - va;
    }
    // String sort (Vietnamese-aware)
    const cmp = String(va).localeCompare(String(vb), 'vi', { sensitivity: 'base' });
    return sortState.dir === 'asc' ? cmp : -cmp;
  });

  renderTable(sorted);
}
```

---

### 31.6 Quy Tắc UX — Sort

```
✅ Chỉ những cột có ý nghĩa sort mới là sortable (tên, mã, ngày, số lượng)
✅ Cột STT (số thứ tự) KHÔNG sortable — số thứ tự theo thứ tự hiển thị
✅ Cột "Ghi chú", "Hành động" KHÔNG sortable
✅ Khi sort, STT phải re-index theo thứ tự mới (1, 2, 3...)
✅ Giữ multi-sort nếu dataset phức tạp (Shift+Click = thêm sort key)
✅ Server-side sort: gửi { sort_col, sort_dir } lên API, không sort client
✅ Hiển thị "Đang sắp xếp theo: Tên Hàng (A→Z)" ở trên bảng nếu UX cần
✅ Khi user bấm In / Xuất PDF: thứ tự sort hiện tại được giữ nguyên trên phiếu in (xem Section 31.7)
❌ KHÔNG sort cột merge (rowspan/colspan)
❌ KHÔNG auto-sort khi load trang (trừ khi có default sort rõ ràng từ nghiệp vụ)
```

---

### 31.7 Sort → Print Flow (Thứ Tự Sort Được Giữ Khi In)

#### Luồng Hoạt Động Chuẩn

```
[Screen: Detail Pane]
   ↓ User sort cột "Tên Hàng" A→Z
   ↓ Bảng re-render: KYO SC 203, KYO SC 205, TAKA răng B58...
   ↓ STT re-index: 1, 2, 3...
   ↓ User bấm nút "In" hoặc "Xuất PDF"
   ↓
[Print Template]
   → Render data theo đúng thứ tự đã sort
   → STT trên phiếu in = STT sau sort (1, 2, 3... liên tục)
   → Sort controls (icon ↑↓, filter button) KHÔNG hiện trên phiếu in
   → Dòng "Cộng" vẫn ghim cuối
```

#### Ví Dụ Thực Tế — Phiếu Xuất Kho

Hình phiếu xuất kho (PXK03261100, ngày 20/03/2026) là kết quả **sau khi sort Tên Hàng A→Z + Mã B tăng dần** rồi in ra:

```
Thứ tự sort đã áp dụng:
  1. Nhóm "KYO"   → SC 203, SC 205
  2. Nhóm "TAKA răng" → B58, B59, B60, B61, B62, B63, B64, B65
  3. Nhóm "TAKA trơn" → B58, B59, B61, B62, B64, B65

→ Phiếu in giữ nguyên thứ tự này, STT từ 1–16 liên tục
→ Dòng "Cộng" = 220, ghim cuối bảng
```

#### Implementation — Truyền Sort State Vào Print

```javascript
// ── Screen: lưu sort state hiện tại ──
let currentSortedData = [...originalData]; // đã sort

// ── Khi user bấm "In" ──
function handlePrint() {
  // Truyền data đã sort vào print template
  printTemplate.render({
    items: currentSortedData,   // ← thứ tự sort
    total: calcTotal(currentSortedData),
    // metadata header: không đổi
    docNo: doc.no,
    date:  doc.date,
    customer: doc.customer,
  });

  window.print(); // hoặc Puppeteer
}

// ── Print template: nhận data, re-index STT ──
function renderPrintRows(items) {
  return items.map((item, index) => ({
    stt:      index + 1,          // STT theo thứ tự sort
    ten_hang: item.ten_hang,
    dvt:      item.dvt,
    yeu_cau:  item.so_luong_yc,
    // ...
  }));
}
```

#### Quy Tắc Sort → Print

```
✅ Phiếu in LUÔN phản ánh thứ tự sort đang active trên screen
✅ STT trên phiếu in = STT sau sort (re-index từ 1)
✅ Sort controls (↑↓ icon, filter dropdown) bị ẩn bởi @media print { display: none }
✅ Nếu chưa sort → phiếu in theo thứ tự nhập liệu / server trả về
✅ Dòng "Cộng" / "Tổng" luôn là dòng cuối cùng, bất kể sort
✅ Ghi chú sort vào footer phiếu nếu cần audit: "Sắp xếp theo: Tên Hàng A→Z"
❌ KHÔNG sort lại data bên trong print template — sort đã xong ở screen
❌ KHÔNG reset về thứ tự gốc khi in
```

#### CSS — Ẩn Sort/Filter Controls Khi In

```css
@media print {
  /* Ẩn toàn bộ sort & filter controls */
  .sort-icon,
  .col-filter-btn,
  .filter-bar,
  .filter-panel,
  .active-filters {
    display: none !important;
  }

  /* Header th vẫn hiện nhưng không interactive */
  .sortable-col {
    cursor: default;
    pointer-events: none;
  }

  /* Xóa hover effect */
  .sortable-col:hover {
    background: transparent;
  }
}
```



> Khác với **Filter Bar** (Section 10.2/24) lọc toàn bộ dataset, **Column Filter** lọc trực tiếp trong từng cột header.

### 32.1 Phân Biệt 3 Kiểu Filter

| Kiểu | Vị trí | Phù hợp | Ví dụ |
|------|--------|----------|-------|
| **Filter Bar** | Trên bảng | 2–4 trường, filter phổ biến | Lọc kho, trạng thái |
| **Column Filter** | Trong header cột | Filter trực tiếp theo giá trị cột | Lọc DVT = "Sợi" |
| **Filter Panel** (Sidebar) | Bên phải | ≥ 5 trường, filter phức tạp | Báo cáo nhiều chiều |

---

### 32.2 Column Filter Dropdown — Anatomy

```
┌─────────────────────────────┐
│ 🔍 [Tìm trong cột...      ] │  ← search trong options
├─────────────────────────────┤
│ ☑ (Chọn tất cả)             │
│ ─────────────────────────── │
│ ☑ Sợi                  (12) │  ← value + count
│ ☑ Cái                   (2) │
│ ☐ Bộ                    (0) │
├─────────────────────────────┤
│ [Xóa]          [Áp dụng]    │
└─────────────────────────────┘
```

---

### 32.3 Column Filter Icon — Trạng Thái

```html
<!-- Trong th header, cạnh sort icon -->
<th class="sortable-col" data-col="dvt">
  <div class="th-inner">
    <span class="th-label">DVT</span>
    <span class="sort-icon" aria-hidden="true">...</span>

    <!-- Column filter trigger -->
    <button class="col-filter-btn"
            aria-label="Lọc cột DVT"
            aria-haspopup="listbox"
            aria-expanded="false"
            onclick="openColFilter(event, 'dvt')">
      <!-- Icon: funnel -->
      <svg class="col-filter-icon" aria-hidden="true">...</svg>
      <!-- Badge: active count -->
      <span class="col-filter-badge" hidden>2</span>
    </button>
  </div>
</th>
```

| State | Icon style | Badge |
|-------|-----------|-------|
| Không filter | Funnel mờ (opacity: 0.3), chỉ hiện khi hover | Ẩn |
| Đang filter | Funnel đậm + màu primary | Hiện số lượng filter đang active |

---

### 32.4 CSS — Column Filter

```css
/* Filter button trong header */
.col-filter-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm); /* 4px */
  cursor: pointer;
  opacity: 0;                       /* Ẩn, chỉ hiện khi hover */
  transition: opacity 150ms ease, background 150ms ease;
}

/* Hiện khi hover cả th */
th:hover .col-filter-btn,
.col-filter-btn[aria-expanded="true"] {
  opacity: 1;
}

/* Active: có filter đang áp dụng */
.col-filter-btn.is-active {
  opacity: 1;
  color: var(--color-primary);
}

.col-filter-btn:hover {
  background: var(--bg-subtle);
}

/* Badge đếm active filters */
.col-filter-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  background: var(--color-primary);
  color: white;
  font-size: 10px;
  font-weight: 600;
  border-radius: 7px;
  line-height: 14px;
  text-align: center;
}

/* Dropdown */
.col-filter-dropdown {
  position: absolute;
  z-index: var(--z-dropdown);
  min-width: 220px;
  max-width: 300px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md); /* 8px */
  box-shadow: var(--shadow-lg);
  padding: 8px 0;
}

.col-filter-search {
  width: calc(100% - 16px);
  margin: 0 8px 8px;
  padding: 6px 10px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  font-size: 13px;
}

.col-filter-options {
  max-height: 200px;
  overflow-y: auto;
  padding: 0 8px;
}

.col-filter-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 4px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 13px;
  gap: 8px;
}

.col-filter-option:hover {
  background: var(--bg-subtle);
}

.col-filter-option-count {
  color: var(--text-tertiary);
  font-size: 12px;
  flex-shrink: 0;
}

.col-filter-footer {
  display: flex;
  justify-content: space-between;
  padding: 8px 12px 4px;
  border-top: 1px solid var(--border-subtle);
  margin-top: 4px;
}
```

---

### 32.5 Quy Tắc UX — Column Filter

```
✅ Tối đa 4–5 column filter visible cùng lúc (tránh rối header)
✅ Column filter chỉ cho cột có giá trị hữu hạn (DVT, Trạng thái, Kho...)
✅ Cột text tự do (Ghi chú, Địa chỉ) → KHÔNG column filter
✅ Cột số (Số lượng, Giá) → filter range (min/max) thay vì dropdown
✅ Tổng hợp tất cả active column filter hiện trong Filter Chips bar (Section 10.2)
✅ "Xóa tất cả filter" clear cả Filter Bar lẫn Column Filters
✅ Column filter + Sort hoạt động độc lập, không ảnh hưởng nhau
✅ Kết quả sau filter → khi in sẽ in đúng những dòng đang hiện (dòng bị filter ẩn sẽ không xuất hiện trên phiếu)
❌ Column filter controls (icon funnel, dropdown) bị ẩn trên phiếu in bởi @media print (xem Section 31.7)
```

---

## 33. Master-Detail Layout

### 33.1 Định Nghĩa

**Master**: Danh sách tổng (list/grid) — ví dụ: danh sách phiếu xuất kho.  
**Detail**: Thông tin chi tiết của 1 record được chọn trong Master.

---

### 33.2 Các Pattern Master-Detail

#### Pattern A: Side-by-Side (Phổ biến nhất — Desktop)

```
┌──────────────────────────────────────────────────────┐
│  MASTER LIST (40%)    │  DETAIL PANEL (60%)          │
│  ┌────────────────┐   │  ┌────────────────────────┐  │
│  │ PXK-001 ●      │   │  │  Phiếu Xuất Kho #001   │  │
│  │ PXK-002        │   │  │  Ngày: 20/03/2026       │  │
│  │ PXK-003        │   │  │  Khách: Tiệm Sắt...     │  │
│  │ PXK-004        │   │  │  ─────────────────────  │  │
│  └────────────────┘   │  │  [Detail Table]         │  │
└──────────────────────────────────────────────────────┘
```

**CSS**:
```css
.master-detail-layout {
  display: grid;
  grid-template-columns: 380px 1fr; /* hoặc 40% 60% */
  gap: 0;
  height: calc(100vh - var(--header-height));
  overflow: hidden;
}

.master-pane {
  border-right: 1px solid var(--border-subtle);
  overflow-y: auto;
  background: var(--bg-surface);
}

.detail-pane {
  overflow-y: auto;
  background: var(--bg-page);
  padding: 24px;
}
```

---

#### Pattern B: Full-Page Navigation (Mobile & Đơn Giản)

```
[Master List]  →  click  →  [Detail Page]  →  ← Back
```

**CSS (responsive)**:
```css
/* Desktop: side-by-side */
@media (min-width: 1024px) {
  .master-detail-layout {
    display: grid;
    grid-template-columns: 380px 1fr;
  }
  .detail-pane { display: block; }
}

/* Mobile: stack — detail ẩn cho đến khi chọn */
@media (max-width: 1023px) {
  .master-detail-layout {
    display: block;
  }
  .detail-pane {
    display: none;
    position: fixed;
    inset: 0;
    z-index: var(--z-modal);
    background: var(--bg-page);
  }
  .detail-pane.is-open {
    display: block;
  }
}
```

---

#### Pattern C: Drawer Detail (Overlay — không rời master)

Master vẫn hiện toàn màn hình. Detail slide từ phải như drawer.

```
┌─────────────────────────────────────┬──────────────┐
│  MASTER (full width, dimmed)        │ DETAIL DRAWER│
│  ┌──────────────────────────────┐   │ PXK-001      │
│  │ PXK-001 ●     ← selected    │   │ ...          │
│  │ PXK-002                     │   │              │
│  └──────────────────────────────┘   │ [Close ×]    │
└─────────────────────────────────────┴──────────────┘
```

---

### 33.3 Master Pane — Sort & Filter Cho Master List

Master pane cần đầy đủ:

```
[🔍 Tìm mã, tên khách...  ▼] [DVT ▼] [Kho ▼] [Sort: Ngày ▼]
 ↓ gõ "tiệm" → dropdown suggest:
 ┌─────────────────────────────────────┐
 │ PXK-001 — Tiệm Sắt Phúc Oanh       │
 │ PXK-015 — Tiệm Vật Tư Minh Đức     │
 └─────────────────────────────────────┘
─────────────────────────────────────────────────────
[Kết quả: 24 phiếu]  [Xóa filter]
─────────────────────────────────────────────────────
│ PXK-003  20/03/2026  Tiệm Sắt...  220 cái  │ ●  │
│ PXK-004  19/03/2026  Cty TNHH...   85 cái  │    │
...
```

**Checklist Sort/Filter cho Master**:
```
✅ Search box có dropdown suggest (SearchSelect async — Section 25/34)
   → Gợi ý theo mã phiếu, tên khách hàng khi gõ ≥ 1 ký tự
   → Debounce 200ms, hiển thị tối đa 8 gợi ý
   → Chọn gợi ý → filter ngay, không cần bấm Enter
✅ Filter nhanh: Trạng thái, Kho, Ngày (SearchSelect — Section 25)
✅ Sort: theo Ngày (mặc định desc), Tổng số lượng, Mã phiếu
✅ Hiển thị số kết quả (ví dụ: "24 phiếu")
✅ Selected row highlight rõ ràng (dùng --color-primary-subtle + border-left)
✅ Keyboard navigation: ↑↓ để di chuyển giữa rows, Enter để mở detail
```

---

### 33.4 Detail Pane — Sort & Filter Cho Sub-Table

Bảng chi tiết trong Detail Pane (ví dụ: danh sách hàng hoá trong phiếu xuất kho):

**Khi nào cần Sort/Filter trên sub-table**:

| Số dòng | Sort | Column Filter |
|---------|------|--------------|
| < 8 dòng | ❌ Không cần | ❌ Không cần |
| 8–30 dòng | ✅ Sort cột Tên, Số lượng | ❌ Ít khi cần |
| > 30 dòng | ✅ Sort | ✅ Column Filter |

**Phiếu xuất kho (hình đính kèm)**: Có 16 dòng, đây là kết quả **đã sort Tên Hàng A→Z + mã B tăng dần trước khi in** (KYO → TAKA răng → TAKA trơn). Screen detail pane cần có **Sort** (Tên hàng, Số lượng) và **Column Filter** cho cột DVT (Sợi/Cái). Khi in, thứ tự sort được giữ nguyên — xem Section 31.7.

**Checklist sub-table Detail**:
```
✅ Sort cột Tên hàng (A→Z / Z→A)
✅ Sort cột Số lượng yêu cầu (tăng/giảm)
✅ Column Filter cột DVT nếu có nhiều loại đơn vị
✅ STT re-index sau sort
✅ Dòng "Cộng" (tổng cộng) luôn ghim ở cuối, KHÔNG bị sort
✅ Tìm kiếm nhanh có dropdown suggest (nếu > 20 dòng): gõ tên hàng → suggest từ danh sách đang hiển thị (Section 34)
❌ KHÔNG sort cột Số lô, Ghi chú
```

---

### 33.5 Selected Row State — Master Pane

```css
/* Row bình thường */
.master-row {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
  cursor: pointer;
  transition: background 100ms ease;
}

.master-row:hover {
  background: var(--bg-subtle);
}

/* Row đang được chọn */
.master-row.is-selected {
  background: var(--color-primary-50);  /* e.g. #eff6ff */
  border-left: 3px solid var(--color-primary);
  padding-left: 13px; /* bù 3px border */
}

/* Indicator chấm bên phải */
.master-row.is-selected::after {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-primary);
  margin-left: auto;
  flex-shrink: 0;
}
```

---

### 33.6 Checklist — Master-Detail + Sort + Column Filter

```
MASTER PANE
  [ ] Search box có dropdown suggest (SearchSelect async): tìm mã phiếu, tên khách — Section 25/34
  [ ] Filter bar: Trạng thái, Kho (dùng SearchSelect - Section 25)
  [ ] Sort mặc định: Ngày giảm dần (mới nhất trước)
  [ ] Sortable columns: Ngày, Mã phiếu, Tổng SL (có icon ↕/↑/↓)
  [ ] Selected row highlight: border-left + bg primary-50
  [ ] Keyboard: ↑↓ navigate, Enter mở detail, Esc về list (mobile)
  [ ] Số kết quả hiển thị + chip filter active

DETAIL PANE
  [ ] Sub-table có sort nếu ≥ 8 dòng
  [ ] Sub-table có column filter (DVT, loại hàng) nếu ≥ 30 dòng
  [ ] Dòng "Cộng" ghim cuối, không bị sort/filter
  [ ] Thông tin header (khách hàng, địa chỉ, ngày) KHÔNG sortable
  [ ] Action buttons (In, Xuất PDF, Duyệt): screen-only, ẩn khi print

RESPONSIVE
  [ ] Desktop (≥1024px): side-by-side
  [ ] Mobile (<1024px): full-page navigation hoặc drawer
  [ ] Touch target ≥ 44px cho master rows

ACCESSIBILITY
  [ ] aria-sort trên sortable th
  [ ] aria-selected trên selected master row
  [ ] aria-live="polite" announce khi sort/filter thay đổi số kết quả
  [ ] Focus management: sau khi chọn row → focus vào detail pane
```

---

## 40. Full-Screen Dialog (Sidebar-Aware)

### Vấn Đề

Trong các app có sidebar, khi mở dialog full-screen dùng `w-screen` hoặc `fixed inset-0`, dialog sẽ bị che bởi sidebar vì sidebar có `z-index` cao hơn phần nội dung.

Ngoài ra, shadcn `DialogContent` mặc định dùng:
```css
left: 50%;
transform: translate(-50%, -50%);
```
Nếu bạn ghi đè `left: 64px` mà không reset `transform`, dialog sẽ bị trượt sang góc trái.

### Quy Tắc Bắt Buộc

> **❌ KHÔNG BAO GIỜ** ghi đè `!left-16` lên `DialogContent` shadcn mặc định — transform `translate(-50%)` sẽ gây hiển thị sai.

> **✅ LUÔN DÙNG** `FullScreenDialogContent` cho mọi dialog full-screen trong ứng dụng này.

### Component Chuẩn: `FullScreenDialogContent`

```tsx
// src/components/ui/dialog.tsx
<FullScreenDialogContent>
  {/* Header */}
  <div className="bg-[#1A6B3C] p-4 text-white flex justify-between items-center shrink-0">
    <DialogTitle>Tiêu đề màn hình</DialogTitle>
    <button onClick={onClose} className="text-white/80 hover:text-white">✕</button>
  </div>
  {/* Content */}
  <div className="flex-1 overflow-auto p-4">
    {/* Nội dung chính */}
  </div>
</FullScreenDialogContent>
```

### Cách Hoạt Động

- **Desktop (lg+)**: `left: 64px` (sidebar collapsed = `w-16`) → chiếm phần còn lại màn hình
- **Mobile**: `left: 0` → full màn hình
- `transform: none` — không có translate conflicts
- `z-index: 200` — đủ cao để nằm trên header/overlay

### Sidebar Expanded

Nếu sidebar đang ở trạng thái mở rộng (`w-72`), truyền prop:
```tsx
<FullScreenDialogContent sidebarExpanded={sidebarExpanded}>
```
Khi đó `left` sẽ tự động dùng `lg:left-72`.

### Anti-patterns

| ❌ SAI | ✅ ĐÚNG |
|--------|---------|
| `<DialogContent className="!w-screen !h-screen">` | `<FullScreenDialogContent>` |
| `<DialogContent className="!fixed !inset-0 !left-16">` | `<FullScreenDialogContent>` |
| Dùng `<div>` thay DialogPrimitive | `<FullScreenDialogContent>` |
| Không có close button | Luôn có `<button onClick={onClose}>✕</button>` trong header |

### Checklist Full-Screen Dialog

```
LAYOUT
  [ ] Dùng FullScreenDialogContent (không phải DialogContent)
  [ ] Header: sticky, có title + close button
  [ ] Content area: flex-1 + overflow-auto
  [ ] Footer (nếu có): sticky bottom, có nút Lưu/Hủy

SIDEBAR SYNC
  [ ] Mobile (< lg): left: 0 (full screen)
  [ ] Desktop: left: 64px khi sidebar collapsed
  [ ] Desktop: left: 288px khi sidebar expanded (nếu cần)

UX
  [ ] Close button (✕) luôn visible ở góc phải header
  [ ] Escape key đóng dialog (Radix tự xử lý)
  [ ] Overlay darker (bg-black/80) phủ phần sidebar còn lại trên mobile
```
