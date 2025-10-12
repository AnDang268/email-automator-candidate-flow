# Implementation Guide - Vercel Standard UI

## 🎯 Cách áp dụng Vercel Standard UI vào Project

Tài liệu này hướng dẫn cách sử dụng các classes và components đã được chuẩn hóa theo Vercel Design Guidelines.

---

## 📦 Đã Cài Đặt

### ✅ Files đã được tạo/update:

1. **[tailwind.config.ts](../../tailwind.config.ts)**
   - Breakpoints chuẩn Vercel: 480px, 768px, 1024px, 1280px, 1440px
   - Container widths: 960px, 1170px, 1440px
   - Touch target sizes: 44px mobile, 32px desktop
   - Extended spacing, fontSize

2. **[src/styles/vercel-layout.css](../../src/styles/vercel-layout.css)**
   - Container utilities (.container-main, .container-narrow, .container-wide)
   - Grid system (12-column responsive)
   - Touch target sizes
   - Responsive typography
   - Card/Button/Input components
   - Safe area support

3. **[src/styles/design-system.css](../../src/styles/design-system.css)**
   - Updated mobile breakpoints (479px, 480px-767px, 768px-1023px)
   - Touch target minimum 44px on mobile
   - Responsive card padding

4. **[src/index.css](../../src/index.css)**
   - Import vercel-layout.css
   - All styles loaded in correct order

5. **[docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md](./UI_DESIGN_SYSTEM_VERCEL_STANDARD.md)**
   - Complete design system documentation
   - Breakpoints, spacing, typography, colors
   - All standards and guidelines

---

## 🚀 Quick Start - Sử dụng ngay

### 1. Container Layouts

#### Main Content (1170px max - Vercel standard)

```tsx
<div className="container-main">
  {/* Your content here */}
  {/* Auto-responsive: 16px padding mobile, 24px desktop */}
</div>
```

#### Narrow Content (960px - Reading optimal)

```tsx
<div className="container-narrow">
  <article>
    {/* Blog posts, documentation */}
  </article>
</div>
```

#### Wide Content (1440px - Dashboards, Tables)

```tsx
<div className="container-wide">
  <table>
    {/* Wide data tables */}
  </table>
</div>
```

---

### 2. Responsive Grid (12-column)

```tsx
<div className="container-main">
  <div className="grid-12">
    {/* Desktop: 12 columns, Tablet: 6 columns, Mobile: 1 column (stack) */}

    {/* 4 columns on desktop, 2 on tablet, full on mobile */}
    <div className="col-4">
      <Card>...</Card>
    </div>

    <div className="col-4">
      <Card>...</Card>
    </div>

    <div className="col-4">
      <Card>...</Card>
    </div>
  </div>
</div>
```

**Kết quả:**
- **Desktop (≥1024px)**: 3 cards cạnh nhau (mỗi cái 4/12 columns)
- **Tablet (768-1023px)**: 3 cards cạnh nhau (mỗi cái 2/6 columns)
- **Mobile (<768px)**: 3 cards chồng lên nhau (full width)

---

### 3. Buttons (Touch-friendly)

#### Vercel Style Button

```tsx
<button className="btn-vercel bg-primary text-white">
  Click me
</button>
```

**Auto-responsive:**
- Desktop: 40px height, 14px font
- Mobile: 44px height, 16px font (prevent iOS zoom)

#### Tailwind Touch Target

```tsx
<button className="min-h-touch lg:min-h-touch-sm">
  {/* 44px mobile, 32px desktop */}
  Click
</button>
```

---

### 4. Inputs (Touch-friendly)

#### Vercel Style Input

```tsx
<input
  type="text"
  className="input-vercel"
  placeholder="Enter text..."
/>
```

**Auto-responsive:**
- Desktop: 40px height, 14px font
- Mobile: 48px height, 16px font (prevent iOS zoom)

---

### 5. Cards

#### Vercel Style Card

```tsx
<div className="card-vercel">
  <h3 className="text-h3">Card Title</h3>
  <p className="text-body">Card content...</p>
</div>
```

**Auto-responsive:**
- Desktop: 24px padding, 12px border-radius
- Mobile: 16px padding, 8px border-radius
- Hover: lift effect với shadow

---

### 6. Typography

#### Display Text (Hero headings)

```tsx
<h1 className="text-display">
  Welcome to KTT HR
</h1>
```

**Auto-responsive:**
- Mobile: 36px
- Desktop: 48px

#### Responsive Headings

```tsx
<h1 className="text-h1">Page Title</h1>          {/* 30px → 36px */}
<h2 className="text-h2">Section Title</h2>       {/* 24px → 30px */}
<h3 className="text-h3">Subsection Title</h3>    {/* 20px → 24px */}
<p className="text-body">Body text always 16px</p>
```

---

### 7. Spacing

#### Section Spacing (Auto-responsive)

```tsx
<section className="section-spacing">
  {/* Auto padding:
      - Mobile: 32px top/bottom
      - Tablet: 48px top/bottom
      - Desktop: 64px top/bottom
  */}
</section>
```

#### Card Spacing

```tsx
<div className="card-spacing">
  {/* Auto padding:
      - Mobile: 16px
      - Desktop: 24px
  */}
</div>
```

#### Tailwind Spacing (8px grid)

```tsx
<div className="p-4">       {/* 16px - base unit */}
<div className="p-6">       {/* 24px - section spacing */}
<div className="p-8">       {/* 32px - component spacing */}
<div className="gap-6">     {/* 24px - grid gap */}
```

---

### 8. Responsive Utilities

#### Hide on Mobile

```tsx
<div className="hidden-mobile">
  {/* Hiển thị tablet/desktop, ẩn trên mobile */}
  Desktop sidebar
</div>
```

#### Hide on Desktop

```tsx
<div className="hidden-desktop">
  {/* Hiển thị mobile, ẩn trên tablet/desktop */}
  Mobile menu
</div>
```

#### Stack on Mobile, Row on Desktop

```tsx
<div className="stack-mobile">
  <button>Action 1</button>
  <button>Action 2</button>
  {/* Mobile: chồng lên nhau (column)
      Desktop: cạnh nhau (row) */}
</div>
```

---

### 9. Safe Area (iOS Notch Support)

```tsx
<header className="safe-all">
  {/* Auto-padding cho notch/safe areas */}
</header>

<div className="safe-left safe-right">
  {/* Chỉ safe area trái/phải */}
</div>
```

---

## 📝 Migration Guide - Update Existing Components

### Ví dụ 1: Update Dashboard Page

**❌ Before:**

```tsx
<div className="p-6">
  <div className="grid grid-cols-3 gap-4">
    <Card>...</Card>
    <Card>...</Card>
    <Card>...</Card>
  </div>
</div>
```

**✅ After (Vercel Standard):**

```tsx
<div className="container-main section-spacing">
  <div className="grid-12">
    <div className="col-4"><Card>...</Card></div>
    <div className="col-4"><Card>...</Card></div>
    <div className="col-4"><Card>...</Card></div>
  </div>
</div>
```

**Improvements:**
- ✅ Max-width 1170px (Vercel standard)
- ✅ Auto-responsive padding (16px mobile, 24px desktop)
- ✅ Grid stacks on mobile (100% width)
- ✅ Proper spacing (32px mobile, 64px desktop)

---

### Ví dụ 2: Update Form

**❌ Before:**

```tsx
<input className="border p-2 rounded" />
<button className="bg-blue-500 text-white p-2">
  Submit
</button>
```

**✅ After (Vercel Standard):**

```tsx
<input className="input-vercel" />
<button className="btn-vercel bg-primary text-white">
  Submit
</button>
```

**Improvements:**
- ✅ Input: 40px desktop, 48px mobile (touch-friendly)
- ✅ Button: 40px desktop, 44px mobile (iOS standard)
- ✅ Font-size 16px mobile (prevent iOS zoom)
- ✅ Proper focus states
- ✅ Smooth transitions

---

### Ví dụ 3: Update Card Grid

**❌ Before:**

```tsx
<div className="max-w-7xl mx-auto">
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
    <div className="bg-white rounded p-4 shadow">...</div>
    <div className="bg-white rounded p-4 shadow">...</div>
    <div className="bg-white rounded p-4 shadow">...</div>
  </div>
</div>
```

**✅ After (Vercel Standard):**

```tsx
<div className="container-main">
  <div className="grid-12">
    <div className="col-4">
      <div className="card-vercel">...</div>
    </div>
    <div className="col-4">
      <div className="card-vercel">...</div>
    </div>
    <div className="col-4">
      <div className="card-vercel">...</div>
    </div>
  </div>
</div>
```

**Improvements:**
- ✅ Max-width 1170px (not 1280px/7xl)
- ✅ Proper breakpoints (480px, 768px, 1024px)
- ✅ Vercel card styling (border, shadow, hover)
- ✅ Responsive padding (16px mobile, 24px desktop)

---

## 🎨 Tailwind Classes - Vercel Breakpoints

### Responsive Design với Breakpoints mới:

```tsx
<div className="
  p-4              {/* Mobile: 16px */}
  sm:p-5           {/* 480px+: 20px */}
  md:p-6           {/* 768px+: 24px */}
  lg:p-8           {/* 1024px+: 32px */}
  xl:p-10          {/* 1280px+: 40px */}
  2xl:p-12         {/* 1440px+: 48px */}
">
  Content
</div>
```

### Grid Columns:

```tsx
<div className="
  grid
  grid-cols-1       {/* Mobile: 1 column */}
  sm:grid-cols-2    {/* 480px+: 2 columns */}
  md:grid-cols-2    {/* 768px+: 2 columns */}
  lg:grid-cols-3    {/* 1024px+: 3 columns */}
  xl:grid-cols-4    {/* 1280px+: 4 columns */}
">
```

### Max Width:

```tsx
<div className="
  w-full
  max-w-content-main    {/* 1170px - Vercel standard */}
  mx-auto
  px-4 md:px-6
">
```

---

## 🔍 Testing Checklist

### Desktop (≥1024px):
- [ ] Max-width 1170px for main content
- [ ] Padding 24px left/right
- [ ] Touch targets ≥32px × 32px
- [ ] Font sizes readable (14px-16px body)
- [ ] Grid displays 12 columns

### Tablet (768-1023px):
- [ ] Content adapts to screen
- [ ] Padding 24px left/right
- [ ] Touch targets ≥40px × 40px
- [ ] Grid displays 6 columns
- [ ] Font sizes adjusted

### Mobile (< 768px):
- [ ] Full width with 16px padding
- [ ] Touch targets ≥44px × 44px (iOS standard)
- [ ] Font size ≥16px (prevent zoom)
- [ ] Grid stacks to 1 column
- [ ] Buttons/inputs full width or min 44px

### Ultra-wide (≥1440px):
- [ ] Content centered (max 1170px)
- [ ] No horizontal scroll
- [ ] Proper margins left/right
- [ ] Test at 50% zoom

---

## 📚 Reference

- **Design System**: [UI_DESIGN_SYSTEM_VERCEL_STANDARD.md](./UI_DESIGN_SYSTEM_VERCEL_STANDARD.md)
- **Vercel Guidelines**: https://vercel.com/design/guidelines
- **Tailwind Config**: [tailwind.config.ts](../../tailwind.config.ts)
- **Layout CSS**: [vercel-layout.css](../../src/styles/vercel-layout.css)

---

**Version:** 1.0.0
**Last Updated:** 2025-10-12
**Status:** ✅ Ready to use
