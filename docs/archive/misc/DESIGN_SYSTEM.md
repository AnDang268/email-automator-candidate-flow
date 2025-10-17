# 🎨 KTT HR MANAGEMENT - DESIGN SYSTEM

**Version:** 1.0.0
**Last Updated:** 2025-10-01
**Status:** ✅ Standardized & Active

---

## 🎯 DESIGN PRINCIPLES

### Core Values
1. **Consistency** - Đồng bộ màu sắc, typography, spacing trên toàn hệ thống
2. **Accessibility** - Contrast ratio đạt chuẩn WCAG AA
3. **Professional** - Thiết kế chuyên nghiệp cho môi trường doanh nghiệp
4. **Brand Identity** - Màu đỏ (Red) là màu chủ đạo của KTT

---

## 🎨 COLOR SYSTEM

### Primary Colors

#### Brand Red (Primary)
```css
--brand-red-50: #fef2f2;
--brand-red-100: #fee2e2;
--brand-red-500: #ef4444;  /* Main brand color */
--brand-red-600: #dc2626;  /* Primary interactive */
--brand-red-700: #b91c1c;
--brand-red-900: #7f1d1d;
```

**Usage:**
- Header backgrounds: `bg-red-600`
- Primary buttons (destructive actions): `bg-red-600 text-white`
- Action button text: `text-red-600`
- Icons & accents: `text-red-600`

#### Neutral Gray (Secondary)
```css
--gray-50: #fafafa;
--gray-100: #f5f5f5;
--gray-200: #e5e5e5;
--gray-300: #d4d4d4;
--gray-500: #737373;
--gray-600: #525252;
--gray-700: #404040;
--gray-900: #171717;
```

**Usage:**
- Body background: `bg-gray-50`
- Card background: `bg-white`
- Text primary: `text-gray-900`
- Text secondary: `text-gray-600`
- Borders: `border-gray-200`

#### Success Green
```css
--green-50: #f0fdf4;
--green-100: #dcfce7;
--green-500: #22c55e;
--green-600: #16a34a;
```

**Usage:**
- Success states: `bg-green-100 text-green-800`
- Approved status: `bg-green-600 text-white`

#### Warning Yellow
```css
--yellow-50: #fefce8;
--yellow-100: #fef9c3;
--yellow-500: #eab308;
--yellow-600: #ca8a04;
```

**Usage:**
- Warning states: `bg-yellow-100 text-yellow-800`
- Pending/in-progress: `bg-yellow-500 text-white`

#### Info Blue
```css
--blue-50: #eff6ff;
--blue-100: #dbeafe;
--blue-500: #3b82f6;
--blue-600: #2563eb;
```

**Usage:**
- Information states: `bg-blue-100 text-blue-800`
- Links: `text-blue-600 hover:text-blue-700`

---

## 🖼️ LAYOUT PATTERNS

### Page Header (Standard)
```tsx
// ✅ CORRECT - Red header with white text
<div className="bg-red-600 text-white px-6 py-4 rounded-lg shadow-md">
  <h1 className="text-2xl font-bold">HR Management Dashboard</h1>
  <p className="text-red-50 mt-1">Quản lý ứng viên và quy trình tuyển dụng</p>
</div>
```

**Rules:**
- Background: `bg-red-600` (REQUIRED)
- Title text: `text-white` (REQUIRED)
- Subtitle/description: `text-red-50` (REQUIRED)
- Padding: `px-6 py-4` (STANDARD)
- Border radius: `rounded-lg` (STANDARD)

### Action Buttons in Header
```tsx
// ✅ CORRECT - White background, red text
<Button
  variant="outline"
  className="bg-white text-red-600 border-white hover:bg-red-50"
>
  <Plus className="h-4 w-4" />
  Thêm ứng viên
</Button>
```

**Rules:**
- Background: `bg-white` (REQUIRED)
- Text: `text-red-600` (REQUIRED)
- Border: `border-white` or `border-red-500`
- Hover: `hover:bg-red-50 hover:text-red-700`
- Icon color: inherits from text (red)

### Stats Cards
```tsx
// ✅ CORRECT - White card with colored accent
<Card className="bg-white border-gray-200 shadow-sm">
  <CardHeader className="pb-2">
    <CardTitle className="text-sm font-medium text-gray-600">
      Total Candidates
    </CardTitle>
  </CardHeader>
  <CardContent>
    <div className="text-3xl font-bold text-gray-900">1,234</div>
    <p className="text-xs text-green-600 mt-1">↑ 12% từ tháng trước</p>
  </CardContent>
</Card>
```

### Data Tables/Cards
```tsx
// ✅ CORRECT - Clean white background
<Card className="bg-white border-gray-200">
  <CardHeader>
    <CardTitle className="text-lg font-semibold text-gray-900">
      Danh sách ứng viên
    </CardTitle>
  </CardHeader>
  <CardContent>
    {/* Table content */}
  </CardContent>
</Card>
```

---

## 🔘 BUTTON SYSTEM

### Button Variants

#### Primary Button (Destructive/Critical Actions)
```tsx
<Button variant="default" className="bg-red-600 text-white hover:bg-red-700">
  Delete
</Button>
```

#### Secondary Button (Standard Actions)
```tsx
<Button variant="outline" className="bg-white text-red-600 border-red-500 hover:bg-red-50">
  <Plus /> Add Item
</Button>
```

#### Ghost Button (Minimal Actions)
```tsx
<Button variant="ghost" className="text-gray-600 hover:text-gray-900 hover:bg-gray-100">
  Cancel
</Button>
```

#### Success Button
```tsx
<Button variant="default" className="bg-green-600 text-white hover:bg-green-700">
  Approve
</Button>
```

### Button Sizing
```tsx
// Small
<Button size="sm">Action</Button>  // h-9 px-3 text-sm

// Default
<Button size="default">Action</Button>  // h-10 px-4 text-base

// Large
<Button size="lg">Action</Button>  // h-11 px-8 text-lg
```

---

## 📝 TYPOGRAPHY SYSTEM

### Font Families
```css
/* Primary font (body, UI) */
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

/* Monospace (code, IDs) */
font-family: 'JetBrains Mono', 'Fira Code', monospace;
```

### Text Hierarchy

#### Page Title (H1)
```tsx
<h1 className="text-3xl md:text-4xl font-bold text-white">
  Dashboard
</h1>
```

#### Section Title (H2)
```tsx
<h2 className="text-2xl font-semibold text-gray-900">
  Candidates Overview
</h2>
```

#### Card Title (H3)
```tsx
<h3 className="text-lg font-semibold text-gray-900">
  Recent Applications
</h3>
```

#### Subsection Title (H4)
```tsx
<h4 className="text-base font-medium text-gray-700">
  Personal Information
</h4>
```

#### Body Text
```tsx
<p className="text-base text-gray-900">Primary content</p>
<p className="text-sm text-gray-600">Secondary content</p>
<p className="text-xs text-gray-500">Tertiary content</p>
```

---

## 📐 SPACING SYSTEM

### Standard Spacing Scale
```css
0: 0px
1: 4px    (0.25rem)
2: 8px    (0.5rem)
3: 12px   (0.75rem)
4: 16px   (1rem)     /* Most common */
6: 24px   (1.5rem)   /* Section spacing */
8: 32px   (2rem)     /* Large spacing */
12: 48px  (3rem)     /* Extra large */
```

### Common Patterns
```tsx
// Card padding
<Card className="p-4 md:p-6">

// Section spacing
<div className="space-y-6">

// Grid gaps
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">

// Page container
<div className="container mx-auto px-4 py-6">
```

---

## 📊 STATUS & BADGE SYSTEM

### Application Status Colors
```tsx
const STATUS_COLORS = {
  PENDING: 'bg-gray-100 text-gray-800',
  SCREENING: 'bg-blue-100 text-blue-800',
  INTERVIEW: 'bg-yellow-100 text-yellow-800',
  ACCEPT: 'bg-green-100 text-green-800',
  REJECT: 'bg-red-100 text-red-800',
};
```

### Asset Status Colors
```tsx
const ASSET_STATUS_COLORS = {
  ACTIVE: 'bg-green-100 text-green-800',
  INACTIVE: 'bg-gray-100 text-gray-800',
  MAINTENANCE: 'bg-yellow-100 text-yellow-800',
  RETIRED: 'bg-red-100 text-red-800',
};
```

### Badge Component
```tsx
<Badge className="bg-green-100 text-green-800 border-green-200">
  Active
</Badge>
```

---

## 🎭 COMPONENT PATTERNS

### Page Structure
```tsx
<ResponsiveContainer>
  {/* Page Header - Red background */}
  <div className="bg-red-600 text-white px-6 py-4 rounded-lg shadow-md">
    <h1 className="text-2xl font-bold">Page Title</h1>
    <p className="text-red-50 mt-1">Page description</p>

    {/* Action buttons - White with red text */}
    <div className="flex gap-2 mt-4">
      <Button variant="outline" className="bg-white text-red-600">
        Action 1
      </Button>
    </div>
  </div>

  {/* Stats Section - White cards */}
  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
    <StatsCard />
  </div>

  {/* Main Content - White card */}
  <Card className="bg-white mt-6">
    <CardHeader>
      <CardTitle>Content Section</CardTitle>
    </CardHeader>
    <CardContent>
      {/* Content */}
    </CardContent>
  </Card>
</ResponsiveContainer>
```

### Form Layout
```tsx
<form className="space-y-4">
  <div className="space-y-2">
    <Label htmlFor="name" className="text-sm font-medium text-gray-700">
      Name
    </Label>
    <Input
      id="name"
      className="bg-white border-gray-300 focus:border-red-500 focus:ring-red-500"
    />
  </div>

  <div className="flex gap-2 justify-end">
    <Button variant="ghost">Cancel</Button>
    <Button variant="default" className="bg-red-600 text-white">
      Save
    </Button>
  </div>
</form>
```

---

## 🚨 DO's and DON'Ts

### ✅ DO
- Use `bg-red-600` for ALL page headers
- Use `text-white` for header titles
- Use `bg-white text-red-600` for action buttons
- Use white backgrounds for cards (`bg-white`)
- Use consistent spacing (`space-y-6`, `gap-4`)
- Use semantic status colors (green=success, red=error, yellow=warning)

### ❌ DON'T
- ❌ Use different header background colors (NO blue, green, etc.)
- ❌ Mix button styles (all action buttons must be white bg + red text)
- ❌ Use hardcoded hex colors (use Tailwind classes)
- ❌ Use inconsistent spacing
- ❌ Use colored backgrounds for data cards (only white)
- ❌ Use red for success states (use green)

---

## 📱 RESPONSIVE BREAKPOINTS

```css
sm: 640px   /* Mobile landscape */
md: 768px   /* Tablet */
lg: 1024px  /* Desktop */
xl: 1280px  /* Large desktop */
2xl: 1536px /* Extra large */
```

### Responsive Patterns
```tsx
// Responsive grid
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

// Responsive padding
<div className="px-4 md:px-6 lg:px-8">

// Responsive text
<h1 className="text-2xl md:text-3xl lg:text-4xl">

// Hide on mobile
<div className="hidden md:block">
```

---

## 🎯 IMPLEMENTATION CHECKLIST

### For All Pages
- [ ] Header uses `bg-red-600 text-white`
- [ ] Action buttons use `bg-white text-red-600`
- [ ] Cards use `bg-white border-gray-200`
- [ ] Stats use proper color coding
- [ ] Spacing is consistent (`space-y-6`, `gap-4`)
- [ ] Typography follows hierarchy
- [ ] Status badges use semantic colors
- [ ] Forms use consistent styling
- [ ] Mobile responsive
- [ ] Accessible contrast ratios

### Testing
1. Check header colors on all pages
2. Verify button styling consistency
3. Test responsive layouts
4. Validate color contrast (WCAG AA)
5. Check status badge colors
6. Verify spacing consistency

---

## 📚 RELATED FILES

### Core Files
- [tailwind.config.ts](../tailwind.config.ts) - Tailwind configuration
- [src/index.css](../src/index.css) - Global CSS & design tokens
- [src/components/ui/button.tsx](../src/components/ui/button.tsx) - Button component

### Component Files
- All pages in `src/pages/` must follow this design system
- All components in `src/components/` must use standard colors

---

**Maintained by:** Development Team
**Review Cycle:** Monthly
**Next Review:** 2025-11-01
