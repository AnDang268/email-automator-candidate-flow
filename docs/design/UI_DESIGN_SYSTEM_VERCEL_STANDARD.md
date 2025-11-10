# UI Design System - Vercel Standard

## 📐 Chuẩn thiết kế theo Vercel Design Guidelines

Tài liệu này định nghĩa các chuẩn UI/UX cho toàn bộ project **KTT HR Management System**, tuân theo [Vercel Design Guidelines](https://vercel.com/design/guidelines) và các best practices hiện đại.

---

## 🖥️ Responsive Breakpoints (Vercel Standard)

### Standard Breakpoints

| Device | Breakpoint | Min Width | Max Width | Content Width | Notes |
|--------|------------|-----------|-----------|---------------|-------|
| **Mobile (Portrait)** | `xs` | 320px | 479px | 100% - 32px | Minimum 320px support |
| **Mobile (Landscape)** | `sm` | 480px | 767px | 100% - 32px | Touch-friendly UI |
| **Tablet** | `md` | 768px | 1023px | 100% - 48px | Hybrid layout |
| **Desktop** | `lg` | 1024px | 1279px | 960px | Standard desktop |
| **Desktop (Large)** | `xl` | 1280px | 1439px | 1170px | Wide desktop |
| **Desktop (XL)** | `2xl` | 1440px+ | ∞ | 1170px | Ultra-wide, centered |

### Media Query Definition

```css
/* Mobile First Approach */

/* xs: 320px - 479px (default, no media query needed) */

/* sm: 480px+ (Mobile Landscape) */
@media (min-width: 480px) { ... }

/* md: 768px+ (Tablet) */
@media (min-width: 768px) { ... }

/* lg: 1024px+ (Desktop) */
@media (min-width: 1024px) { ... }

/* xl: 1280px+ (Large Desktop) */
@media (min-width: 1280px) { ... }

/* 2xl: 1440px+ (Ultra-wide) */
@media (min-width: 1440px) { ... }
```

### Tailwind Config Breakpoints

```typescript
screens: {
  'xs': '320px',   // Mobile portrait minimum
  'sm': '480px',   // Mobile landscape
  'md': '768px',   // Tablet
  'lg': '1024px',  // Desktop
  'xl': '1280px',  // Large desktop
  '2xl': '1440px', // Ultra-wide
}
```

---

## 📦 Container & Content Width

### Desktop (≥1024px)

```css
/* Main Content Container */
.container-main {
  max-width: 1170px;  /* Vercel standard */
  margin: 0 auto;
  padding: 0 24px;
}

/* Narrow Content (Reading) */
.container-narrow {
  max-width: 960px;
  margin: 0 auto;
  padding: 0 24px;
}

/* Wide Content (Tables, Dashboards) */
.container-wide {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 24px;
}
```

### Mobile & Tablet (<1024px)

```css
/* Full Width with Side Padding */
.container-mobile {
  width: 100%;
  padding: 0 16px; /* Mobile */
}

@media (min-width: 768px) {
  .container-mobile {
    padding: 0 24px; /* Tablet */
  }
}
```

### Safe Area (iOS Notch Support)

```css
.container-safe {
  padding-left: max(16px, env(safe-area-inset-left));
  padding-right: max(16px, env(safe-area-inset-right));
  padding-top: max(0px, env(safe-area-inset-top));
  padding-bottom: max(0px, env(safe-area-inset-bottom));
}
```

---

## 🎯 Hit Target Sizes (Vercel Standard)

### Minimum Touch Targets

| Element | Desktop | Mobile | Notes |
|---------|---------|--------|-------|
| **Button** | 32px × 32px | 44px × 44px | iOS/Android standard |
| **Icon Button** | 32px × 32px | 44px × 44px | Sufficient tap area |
| **Link** | 24px × 24px | 44px × 44px | Inline links smaller OK |
| **Checkbox** | 20px × 20px | 32px × 32px | With padding to 44px |
| **Radio** | 20px × 20px | 32px × 32px | With padding to 44px |
| **Input** | auto × 40px | auto × 48px | Height minimum |
| **Select** | auto × 40px | auto × 48px | Height minimum |

### Implementation

```css
/* Button - Desktop */
.btn-desktop {
  min-height: 40px;
  min-width: 40px;
  padding: 8px 16px;
  font-size: 14px;
}

/* Button - Mobile */
@media (max-width: 767px) {
  .btn-mobile {
    min-height: 44px;
    min-width: 44px;
    padding: 12px 20px;
    font-size: 16px; /* Prevent iOS zoom */
  }
}

/* Icon Button - Universal */
.btn-icon {
  min-height: 44px;
  min-width: 44px;
  padding: 10px;
}
```

---

## 📏 Spacing Scale (Vercel Standard)

### Base Scale (8px Grid)

| Token | Value | Pixels | Usage |
|-------|-------|--------|-------|
| `spacing-0` | 0 | 0px | Reset |
| `spacing-1` | 0.25rem | 4px | Tiny gaps |
| `spacing-2` | 0.5rem | 8px | Small gaps |
| `spacing-3` | 0.75rem | 12px | Medium gaps |
| `spacing-4` | 1rem | 16px | **Base unit** |
| `spacing-5` | 1.25rem | 20px | Large gaps |
| `spacing-6` | 1.5rem | 24px | Section spacing |
| `spacing-8` | 2rem | 32px | Component spacing |
| `spacing-10` | 2.5rem | 40px | Large spacing |
| `spacing-12` | 3rem | 48px | XL spacing |
| `spacing-16` | 4rem | 64px | Section breaks |
| `spacing-20` | 5rem | 80px | Page sections |
| `spacing-24` | 6rem | 96px | Hero sections |

### Responsive Spacing

```css
/* Mobile: Tighter spacing */
.section-spacing {
  padding-top: 32px;
  padding-bottom: 32px;
}

/* Tablet: Medium spacing */
@media (min-width: 768px) {
  .section-spacing {
    padding-top: 48px;
    padding-bottom: 48px;
  }
}

/* Desktop: Generous spacing */
@media (min-width: 1024px) {
  .section-spacing {
    padding-top: 64px;
    padding-bottom: 64px;
  }
}
```

---

## 🎨 Typography Scale

### Font Sizes (Responsive)

| Element | Mobile | Desktop | Line Height | Weight |
|---------|--------|---------|-------------|--------|
| **Display** | 36px | 48px | 1.1 | 700 |
| **H1** | 30px | 36px | 1.2 | 700 |
| **H2** | 24px | 30px | 1.3 | 600 |
| **H3** | 20px | 24px | 1.4 | 600 |
| **H4** | 18px | 20px | 1.4 | 600 |
| **H5** | 16px | 18px | 1.5 | 500 |
| **H6** | 14px | 16px | 1.5 | 500 |
| **Body** | 16px | 16px | 1.6 | 400 |
| **Small** | 14px | 14px | 1.5 | 400 |
| **Tiny** | 12px | 12px | 1.4 | 400 |

### Font Stack (Vercel Standard)

```css
:root {
  /* Primary Font */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI',
               'Roboto', 'Helvetica Neue', Arial, sans-serif;

  /* Monospace Font */
  --font-mono: 'SF Mono', 'Monaco', 'Inconsolata', 'Fira Code',
               'Droid Sans Mono', monospace;
}

body {
  font-family: var(--font-sans);
  font-size: 16px; /* Prevent iOS zoom on input focus */
  line-height: 1.6;
  letter-spacing: -0.01em; /* Optical adjustment */
}
```

### Font Size Implementation

```css
/* Mobile-first approach */
.text-display {
  font-size: 2.25rem; /* 36px */
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.025em;
}

@media (min-width: 1024px) {
  .text-display {
    font-size: 3rem; /* 48px */
  }
}
```

---

## 🎭 Border Radius

| Token | Value | Pixels | Usage |
|-------|-------|--------|-------|
| `radius-none` | 0 | 0px | Square |
| `radius-sm` | 0.375rem | 6px | Subtle rounding |
| `radius-DEFAULT` | 0.5rem | 8px | **Standard** |
| `radius-md` | 0.625rem | 10px | Cards |
| `radius-lg` | 0.75rem | 12px | Modals |
| `radius-xl` | 1rem | 16px | Large cards |
| `radius-2xl` | 1.5rem | 24px | Hero elements |
| `radius-full` | 9999px | ∞ | Pills, avatars |

---

## 🌑 Shadows (Elevation)

### Shadow Scale

```css
:root {
  /* Subtle Shadow */
  --shadow-xs: 0 1px 2px 0 rgba(0, 0, 0, 0.05);

  /* Small Shadow */
  --shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.1),
               0 1px 2px -1px rgba(0, 0, 0, 0.1);

  /* Medium Shadow (Default) */
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1),
               0 2px 4px -2px rgba(0, 0, 0, 0.1);

  /* Large Shadow */
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
               0 4px 6px -4px rgba(0, 0, 0, 0.1);

  /* XL Shadow */
  --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1),
               0 8px 10px -6px rgba(0, 0, 0, 0.1);

  /* 2XL Shadow */
  --shadow-2xl: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}
```

---

## 📱 Mobile-First Layout Principles

### 1. Flex/Grid Over Fixed Widths

```css
/* ❌ Bad: Fixed width */
.container {
  width: 1200px;
}

/* ✅ Good: Flexible width */
.container {
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}
```

### 2. Intrinsic Sizing

```css
/* ❌ Bad: JavaScript measurement */
// element.style.width = calculateWidth() + 'px';

/* ✅ Good: CSS intrinsic */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}
```

### 3. Safe Area Respect

```css
.header {
  padding-top: max(16px, env(safe-area-inset-top));
  padding-left: max(16px, env(safe-area-inset-left));
  padding-right: max(16px, env(safe-area-inset-right));
}
```

---

## ⌨️ Keyboard & Accessibility

### Focus States (Vercel Standard)

```css
/* Visible focus ring */
button:focus-visible,
a:focus-visible,
input:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
  border-radius: var(--radius);
}

/* Remove outline when not keyboard navigating */
button:focus:not(:focus-visible) {
  outline: none;
}
```

### Minimum Contrast Ratios (WCAG AAA)

| Element | Contrast Ratio | Example |
|---------|----------------|---------|
| **Body Text** | ≥ 7:1 | #1a1a1a on #ffffff |
| **Large Text** | ≥ 4.5:1 | #444444 on #ffffff |
| **UI Components** | ≥ 3:1 | Borders, icons |
| **Active States** | ≥ 3:1 | Buttons, links |

---

## 🎨 Color System

### Brand Colors (HSL Format)

```css
:root {
  /* Primary (Blue) */
  --primary: 209 95% 45%;           /* #0f74d4 */
  --primary-hover: 209 95% 40%;     /* #0c63b8 */
  --primary-foreground: 0 0% 100%;  /* #ffffff */

  /* Secondary (Gray) */
  --secondary: 210 10% 96%;         /* #f5f6f7 */
  --secondary-hover: 210 10% 92%;   /* #e8eaec */
  --secondary-foreground: 222 47% 11%; /* #0f172a */

  /* Accent (Cyan) */
  --accent: 183 87% 45%;            /* #0fc5d4 */
  --accent-hover: 183 87% 40%;      /* #0daab7 */
  --accent-foreground: 0 0% 100%;   /* #ffffff */

  /* Success (Green) */
  --success: 145 65% 42%;           /* #25a35a */
  --success-foreground: 0 0% 100%;  /* #ffffff */

  /* Warning (Orange) */
  --warning: 38 95% 56%;            /* #f59e0b */
  --warning-foreground: 0 0% 0%;    /* #000000 */

  /* Error (Red) */
  --error: 0 84% 60%;               /* #ef4444 */
  --error-foreground: 0 0% 100%;    /* #ffffff */

  /* Info (Blue) */
  --info: 209 95% 45%;              /* #0f74d4 */
  --info-foreground: 0 0% 100%;     /* #ffffff */
}
```

---

## 📐 Grid System (12-Column)

### Desktop Grid

```css
.grid-12 {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 24px;
  max-width: 1170px;
  margin: 0 auto;
  padding: 0 24px;
}

/* Column Spans */
.col-1 { grid-column: span 1; }
.col-2 { grid-column: span 2; }
.col-3 { grid-column: span 3; }
.col-4 { grid-column: span 4; }
.col-5 { grid-column: span 5; }
.col-6 { grid-column: span 6; }
.col-7 { grid-column: span 7; }
.col-8 { grid-column: span 8; }
.col-9 { grid-column: span 9; }
.col-10 { grid-column: span 10; }
.col-11 { grid-column: span 11; }
.col-12 { grid-column: span 12; }
```

### Responsive Grid

```css
/* Mobile: Stack */
@media (max-width: 767px) {
  .grid-12 {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .col-1, .col-2, .col-3, .col-4, .col-5, .col-6,
  .col-7, .col-8, .col-9, .col-10, .col-11, .col-12 {
    grid-column: span 1;
  }
}

/* Tablet: 6-column */
@media (min-width: 768px) and (max-width: 1023px) {
  .grid-12 {
    grid-template-columns: repeat(6, 1fr);
    gap: 20px;
  }

  .col-1, .col-2 { grid-column: span 1; }
  .col-3, .col-4 { grid-column: span 2; }
  .col-5, .col-6 { grid-column: span 3; }
  .col-7, .col-8, .col-9 { grid-column: span 4; }
  .col-10, .col-11, .col-12 { grid-column: span 6; }
}
```

---

## 🎬 Animations & Transitions

### Duration Scale

| Token | Value | Usage |
|-------|-------|-------|
| `duration-instant` | 0ms | No animation |
| `duration-fast` | 150ms | Micro-interactions |
| `duration-normal` | 200ms | **Standard** |
| `duration-slow` | 300ms | Complex animations |
| `duration-slower` | 500ms | Page transitions |

### Easing Functions (Vercel Standard)

```css
:root {
  --ease-linear: linear;
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
}
```

### Standard Transitions

```css
/* Button Hover */
.button {
  transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* Card Hover */
.card {
  transition: box-shadow 200ms cubic-bezier(0, 0, 0.2, 1),
              transform 200ms cubic-bezier(0, 0, 0.2, 1);
}

/* Modal Enter/Exit */
.modal {
  transition: opacity 300ms cubic-bezier(0.4, 0, 0.2, 1),
              transform 300ms cubic-bezier(0.4, 0, 0.2, 1);
}
```

---

## 📦 Component Standards

### Cards

```css
.card {
  background: white;
  border: 1px solid hsl(210 20% 90%);
  border-radius: 12px;
  padding: 24px;
  box-shadow: var(--shadow-sm);
  transition: all 200ms ease-out;
}

.card:hover {
  box-shadow: var(--shadow-md);
  border-color: hsl(210 20% 80%);
  transform: translateY(-2px);
}

/* Mobile */
@media (max-width: 767px) {
  .card {
    border-radius: 8px;
    padding: 16px;
  }
}
```

### Buttons

```css
/* Primary Button */
.btn-primary {
  min-height: 40px;
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 500;
  border-radius: 8px;
  background: hsl(var(--primary));
  color: hsl(var(--primary-foreground));
  border: none;
  cursor: pointer;
  transition: all 200ms ease-out;
}

.btn-primary:hover {
  background: hsl(var(--primary-hover));
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

/* Mobile */
@media (max-width: 767px) {
  .btn-primary {
    min-height: 44px;
    font-size: 16px; /* Prevent iOS zoom */
    padding: 12px 24px;
  }
}
```

### Inputs

```css
.input {
  min-height: 40px;
  padding: 8px 12px;
  font-size: 14px;
  border: 1px solid hsl(var(--border));
  border-radius: 8px;
  background: white;
  transition: all 200ms ease-out;
}

.input:focus {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 0;
  border-color: transparent;
}

/* Mobile */
@media (max-width: 767px) {
  .input {
    min-height: 48px;
    font-size: 16px; /* Prevent iOS zoom */
    padding: 12px 16px;
  }
}
```

---

## ✅ Checklist - UI Implementation

### Layout
- [ ] Container max-width: 1170px (desktop)
- [ ] Responsive padding: 16px (mobile), 24px (desktop)
- [ ] Safe area insets implemented
- [ ] Grid/Flex layout (no fixed widths)
- [ ] Tested at 50% zoom (ultra-wide)

### Typography
- [ ] Font size ≥16px on mobile (prevent zoom)
- [ ] Line height 1.5-1.6 for body text
- [ ] Letter spacing -0.01em to -0.02em
- [ ] Inter font loaded
- [ ] Responsive font sizes

### Interactions
- [ ] Touch targets ≥44px on mobile
- [ ] Touch targets ≥32px on desktop
- [ ] Focus-visible states styled
- [ ] Hover states have transitions
- [ ] Keyboard navigation works

### Accessibility
- [ ] Contrast ratios ≥7:1 (body)
- [ ] Contrast ratios ≥4.5:1 (large text)
- [ ] Focus indicators visible
- [ ] Semantic HTML used
- [ ] ARIA labels where needed

### Performance
- [ ] Image dimensions specified
- [ ] Critical assets preloaded
- [ ] CSS animations (not JS)
- [ ] Layout shift minimized
- [ ] Mobile-first CSS

---

## 🎨 Component Patterns & Best Practices

### Pattern 1: List View with Inline Editing (Email Config Pattern)

**Use Case:** Managing collections of items (configs, providers, resources)

**Structure:**
```tsx
// List Container
<div className="space-y-4">
  {/* Search & Filters */}
  <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
    <SearchInput />
    <FilterButtons />
  </div>

  {/* Item Cards */}
  {items.map(item => (
    <Card
      key={item.id}
      className={active ? 'ring-2 ring-blue-500 bg-blue-50/50' : ''}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <ItemInfo />
          <ActionButtons />
        </div>
      </CardContent>
    </Card>
  ))}

  {/* Inline Edit Form */}
  {editing && (
    <Card className="border-2 border-blue-500">
      <EditForm />
    </Card>
  )}
</div>
```

**Visual Indicators:**
- **Active Item**: `ring-2 ring-blue-500` + `bg-blue-50/50 dark:bg-blue-950/50`
- **Edit Form**: `border-2 border-blue-500`
- **Status Badge**: Green for active, secondary for inactive

**Action Buttons Pattern:**
```tsx
<div className="flex items-center gap-2">
  {!isActive && (
    <Button size="sm" variant="outline" className="min-h-[40px]">
      Kích hoạt
    </Button>
  )}
  <Button size="sm" variant="outline" className="min-h-[40px]">
    <Edit className="h-4 w-4" />
  </Button>
  <Button
    size="sm"
    variant="destructive"
    disabled={isActive}
    className="min-h-[40px]"
  >
    <Trash2 className="h-4 w-4" />
  </Button>
</div>
```

**Examples in Codebase:**
- `src/pages/SystemAdmin.tsx` - Email Configuration section
- `src/components/AIProviderList.tsx` - AI Provider management

---

### Pattern 2: Search & Filter Controls (Vercel Style)

**Structure:**
```tsx
<div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
  {/* Search Input - Left side */}
  <div className="flex-1 w-full sm:max-w-sm">
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        placeholder="Search..."
        className="pl-9 min-h-[44px] md:min-h-[40px]"
      />
    </div>
  </div>

  {/* Filter Buttons - Right side */}
  <div className="flex flex-wrap gap-2 w-full sm:w-auto">
    <Button variant="outline" size="sm" className="min-h-[44px] md:min-h-[40px]">
      All
    </Button>
    <Button variant="outline" size="sm" className="min-h-[44px] md:min-h-[40px]">
      Active
    </Button>
    <Button variant="outline" size="sm" className="min-h-[44px] md:min-h-[40px]">
      Inactive
    </Button>
  </div>
</div>
```

**Key Features:**
- Icon inside input (left-aligned with `pl-9`)
- Responsive layout: vertical on mobile, horizontal on desktop
- Filter buttons wrap on small screens
- Consistent touch targets (44px mobile, 40px desktop)

---

### Pattern 3: Status Cards with Quick Actions

**Structure:**
```tsx
<div className="p-4 bg-muted rounded-lg">
  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
    {/* Info Section */}
    <div className="flex-1">
      <div className="flex items-center gap-2 mb-2">
        <h4 className="font-medium">Current Configuration</h4>
        <Badge variant={isActive ? "default" : "secondary"}>
          {isActive ? "Active" : "Inactive"}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        Provider: <span className="font-medium text-foreground">{value}</span>
      </p>
    </div>

    {/* Quick Action */}
    <Button variant="outline" size="sm" className="min-h-[44px] md:min-h-[40px]">
      <Settings className="h-4 w-4 mr-2" />
      Configure
    </Button>
  </div>
</div>
```

**Visual Hierarchy:**
- Badge inline with title for compact layout
- Value highlighting with `font-medium text-foreground`
- Quick action button on right (moves below on mobile)

---

### Pattern 4: Responsive Dialog & Form Layout

**Dialog Sizing:**
```tsx
<Dialog>
  <DialogContent className="max-w-[95vw] sm:max-w-md lg:max-w-lg max-h-[90vh] overflow-y-auto">
    {/* Content */}
  </DialogContent>
</Dialog>
```

**Dialog Footer:**
```tsx
<DialogFooter className="flex-col sm:flex-row gap-2">
  <Button
    variant="outline"
    className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
  >
    Cancel
  </Button>
  <Button className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto">
    Save
  </Button>
</DialogFooter>
```

**Form Grid:**
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <div>
    <Label>Field 1</Label>
    <Input className="min-h-[44px] md:min-h-[40px]" />
  </div>
  <div>
    <Label>Field 2</Label>
    <Input className="min-h-[44px] md:min-h-[40px]" />
  </div>
</div>
```

---

### Pattern 5: Table with Clickable Rows

**Structure:**
```tsx
<div className="overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Name</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="text-right">Actions</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {items.map(item => (
        <TableRow
          key={item.id}
          className={`cursor-pointer hover:bg-muted/50 ${
            isActive ? 'bg-blue-50 dark:bg-blue-950' : ''
          }`}
          onClick={() => handleSelect(item.id)}
        >
          <TableCell>{item.name}</TableCell>
          <TableCell>
            <Badge>{item.status}</Badge>
          </TableCell>
          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
            <ActionButtons />
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
</div>
```

**Key Features:**
- Entire row clickable for selection
- Hover state with `hover:bg-muted/50`
- Active row highlighted with blue background
- Action buttons prevent row click with `stopPropagation()`
- Horizontal scroll on mobile with `overflow-x-auto`

---

### Pattern 6: Tab Navigation with Responsive Layout

**Structure:**
```tsx
<Tabs defaultValue="basic" className="w-full">
  <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-1">
    <TabsTrigger
      value="basic"
      className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm"
    >
      Basic Info
    </TabsTrigger>
    {/* More tabs... */}
  </TabsList>

  <TabsContent value="basic" className="space-y-4">
    {/* Content */}
  </TabsContent>
</Tabs>
```

**Responsive Behavior:**
- 2 columns on mobile, 4 columns on desktop
- Smaller text on mobile (`text-xs sm:text-sm`)
- Touch-friendly triggers (44px mobile, 40px desktop)

---

### Pattern 7: Action Button Groups

**Header Action Buttons:**
```tsx
<HeaderActionButtonGroup>
  <HeaderActionButton
    icon={Plus}
    onClick={handleAdd}
  >
    Add Item
  </HeaderActionButton>
  <HeaderActionButton
    icon={Download}
    onClick={handleExport}
  >
    Export
  </HeaderActionButton>
</HeaderActionButtonGroup>
```

**Component Definition** (`src/components/ui/header-action-button.tsx`):
- Standardized white background with red text
- Automatic touch target sizing (44px mobile, 40px desktop)
- Icon + text layout
- Flex-wrap container for responsive behavior

---

## 📋 Component Checklist for New Pages

### Layout Structure
- [ ] Use `ResponsiveContainer` wrapper
- [ ] Page header with title and description
- [ ] Search bar with icon (if needed)
- [ ] Filter buttons (All/Active/Inactive pattern)
- [ ] Action buttons group in top-right

### List/Table Views
- [ ] Card-based list for ≤20 items
- [ ] Table with pagination for >20 items
- [ ] Active item highlighted with ring-2 ring-blue-500
- [ ] Hover states on interactive elements
- [ ] Touch targets ≥44px (mobile), ≥40px (desktop)

### Forms & Editing
- [ ] Inline editing (not dialog) for single items
- [ ] Dialog for complex multi-step forms
- [ ] Grid layout: 1 col (mobile), 2 col (desktop)
- [ ] Input heights: 44px (mobile), 40px (desktop)
- [ ] Footer buttons: flex-col (mobile), flex-row (desktop)
- [ ] Full-width buttons on mobile

### Interactive Elements
- [ ] Buttons have min-h-[44px] md:min-h-[40px]
- [ ] Icon buttons have title attribute
- [ ] Destructive actions have confirmation
- [ ] Active states clearly visible
- [ ] Loading states for async actions

### Responsive Behavior
- [ ] Mobile-first CSS approach
- [ ] Breakpoints: sm(480px), md(768px), lg(1024px)
- [ ] Flex direction: column → row at breakpoints
- [ ] Width: w-full → w-auto at breakpoints
- [ ] Text size: text-xs → text-sm/text-base

---

## 🎯 Real-World Examples

### Email Configuration Management
**File:** `src/pages/SystemAdmin.tsx` (lines 533-608)

**Pattern Used:**
- List view with inline editing
- Active config highlighted with ring-2 ring-green-500
- Inline action buttons (Kích hoạt, Sửa, Test, Xóa)
- Edit form appears when "Sửa" clicked

**Key Code:**
```tsx
{emailConfigs.map((config) => (
  <Card key={config.id} className={config.is_active ? 'ring-2 ring-green-500' : ''}>
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <ItemInfo />
        <ActionButtons />
      </div>
    </CardContent>
  </Card>
))}
```

---

### AI Provider Management
**File:** `src/components/AIProviderList.tsx`

**Pattern Used:**
- Card list with selection
- Ring highlight for active provider (ring-2 ring-blue-500)
- Inline edit form with border-2 border-blue-500
- Add new button in top-right
- Quick actions: Kích hoạt, Edit, Delete

**Visual Hierarchy:**
1. Search & filter controls
2. Current configuration status card
3. Provider list cards
4. Inline edit form (when editing)

---

### Contract Management
**File:** `src/components/ContractsManager.tsx`

**Pattern Used:**
- Table with responsive columns
- Edit/Delete buttons with proper touch targets
- Responsive dialog (95vw → sm:max-w-3xl → lg:max-w-5xl)
- Tab navigation (2 cols mobile, 4 cols desktop)
- Form footer with responsive buttons

---

## 🔧 Component Library Reference

### Core Components

**Button Touch Targets:**
```tsx
// Standard button
<Button className="min-h-[44px] md:min-h-[40px]">Click me</Button>

// Icon button with accessibility
<Button
  size="sm"
  className="min-w-[40px] min-h-[40px] md:min-w-[32px] md:min-h-[32px]"
  title="Edit item"
>
  <Edit className="h-4 w-4" />
  <span className="sr-only">Edit</span>
</Button>
```

**Responsive Input:**
```tsx
<Input
  className="min-h-[44px] md:min-h-[40px]"
  placeholder="Enter text..."
/>
```

**Responsive Dialog:**
```tsx
<DialogContent className="max-w-[95vw] sm:max-w-md lg:max-w-lg">
  <DialogHeader>...</DialogHeader>
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {/* Form fields */}
  </div>
  <DialogFooter className="flex-col sm:flex-row gap-2">
    <Button className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto">
      Save
    </Button>
  </DialogFooter>
</DialogContent>
```

**Status Badge:**
```tsx
// Active/Success
<Badge variant="default" className="bg-green-600">Active</Badge>

// Inactive/Secondary
<Badge variant="secondary">Inactive</Badge>

// Error/Destructive
<Badge variant="destructive">Error</Badge>

// With icon
<Badge variant="default">
  <Check className="h-3 w-3 mr-1" />
  Success
</Badge>
```

---

## Pattern 8: Bulk Operations (Selection & Batch Actions)

**Use Case:** List views requiring bulk delete, enable/disable, or other batch operations

**Structure:**
```tsx
<div className="space-y-4">
  {/* Header with bulk action buttons */}
  <div className="flex justify-between items-center">
    <p className="text-sm text-muted-foreground">{total} items</p>
    <div className="flex gap-2">
      {selectedIds.size > 0 && (
        <Button onClick={handleBulkAction} variant="destructive">
          <Trash2 className="h-4 w-4 mr-2" />
          Xóa {selectedIds.size} mục
        </Button>
      )}
      <Button onClick={handleAdd}>
        <Plus className="h-4 w-4 mr-2" />
        Add Item
      </Button>
    </div>
  </div>

  {/* Select all toolbar */}
  {items.length > 0 && (
    <div className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={selectedIds.size === items.length}
        onChange={handleSelectAll}
        className="h-4 w-4 rounded border-gray-300"
      />
      <span className="text-muted-foreground">
        {selectedIds.size > 0
          ? `Đã chọn ${selectedIds.size} / ${items.length}`
          : 'Chọn tất cả'}
      </span>
    </div>
  )}

  {/* List with checkboxes */}
  <div className="space-y-2">
    {items.map((item) => (
      <Card key={item.id}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            {/* Checkbox */}
            <input
              type="checkbox"
              checked={selectedIds.has(item.id)}
              onChange={() => handleSelectToggle(item.id)}
              disabled={isProtected(item)}
              className="h-4 w-4 rounded border-gray-300"
            />

            {/* Content */}
            <div className="flex-1">
              <h4 className="font-semibold">{item.name}</h4>
              <p className="text-sm text-muted-foreground">{item.description}</p>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleEdit(item)}>
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
</div>
```

**State Management:**
```tsx
const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

// Toggle individual item
const handleSelectToggle = (id: string) => {
  const newSelected = new Set(selectedIds);
  if (newSelected.has(id)) {
    newSelected.delete(id);
  } else {
    newSelected.add(id);
  }
  setSelectedIds(newSelected);
};

// Select all
const handleSelectAll = () => {
  if (selectedIds.size === items.length) {
    setSelectedIds(new Set());
  } else {
    setSelectedIds(new Set(items.map(i => i.id)));
  }
};

// Bulk operation with error handling
const handleBulkDelete = async () => {
  if (selectedIds.size === 0) return;

  // Check protection
  const hasProtected = Array.from(selectedIds).some(id => isProtected(id));
  if (hasProtected) {
    toast.error('Không thể xóa items được bảo vệ');
    return;
  }

  const count = selectedIds.size;
  if (!confirm(`Xóa ${count} item(s)?`)) return;

  try {
    let successCount = 0;
    let errorCount = 0;

    for (const id of selectedIds) {
      try {
        await deleteItem(id);
        successCount++;
      } catch (error) {
        errorCount++;
        console.error(`Failed to delete ${id}:`, error);
      }
    }

    if (successCount > 0) {
      toast.success(`Đã xóa ${successCount} item(s)`);
    }
    if (errorCount > 0) {
      toast.error(`Lỗi khi xóa ${errorCount} item(s)`);
    }

    setSelectedIds(new Set());
    await reloadData();
  } catch (error) {
    toast.error('Lỗi khi xóa hàng loạt');
  }
};
```

**Protection Rules:**
```tsx
// Disable checkbox for protected items
disabled={item.isActive || item.isDefault}

// Visual indication
className={`h-4 w-4 rounded border-gray-300 ${
  isProtected(item) ? 'opacity-50 cursor-not-allowed' : ''
}`}
```

**Variants:**

**1. Bulk Delete (Destructive Action):**
```tsx
<Button onClick={handleBulkDelete} variant="destructive" size="sm">
  <Trash2 className="h-4 w-4 mr-2" />
  Xóa {selectedIds.size} mục
</Button>
```

**2. Bulk Enable/Disable (Toggle Action):**
```tsx
{selectedIds.size > 0 && (
  <>
    <Button onClick={() => handleBulkToggle(true)} variant="outline" size="sm">
      <CheckCircle className="h-4 w-4 mr-2" />
      Bật {selectedIds.size} mục
    </Button>
    <Button onClick={() => handleBulkToggle(false)} variant="outline" size="sm">
      <XCircle className="h-4 w-4 mr-2" />
      Tắt {selectedIds.size} mục
    </Button>
  </>
)}
```

**3. Bulk Export/Download:**
```tsx
<Button onClick={handleBulkExport} variant="outline" size="sm">
  <Download className="h-4 w-4 mr-2" />
  Tải xuống {selectedIds.size} file
</Button>
```

**Real-world Examples:**
- ✅ `src/pages/ImprovedMasterDataManagement.tsx` - All 9 tabs with Pattern 8
- ✅ `src/components/EmailTemplateManager.tsx` - Enhanced with full action buttons  
- ✅ `src/components/AIProviderList.tsx` - Bulk delete with active protection
- ✅ `src/components/AIMappingConfigList.tsx` - Bulk delete with enabled protection
- ✅ `src/components/OCRProviderList.tsx` - Bulk enable/disable

**CRITICAL FIXES COMPLETED:**
1. ✅ **Fixed checkbox selection logic** - Removed `disabled={!item.is_active}` and `filter(item => item.is_active)` restrictions that prevented users from selecting inactive items for bulk enable operations
2. ✅ **Search box standardization** - Added Search icons, `pl-10` padding, consistent layout across all tabs
3. ✅ **Tab icon consistency** - Emoji-based icons: 👤 Nguồn UV, 💼 Vị trí, 🏢 Phòng ban, 👨‍💼 PV viên, 👫 Giới tính, 📍 Địa điểm, 📧 Email, ⚙️ Config
4. ✅ **Email template enhancement** - Added preview, convert buttons (Eye, Code, FileText), inline editing
5. ✅ **Dashboard cleanup** - Removed unnecessary action buttons (Khởi tạo, Chẩn đoán, Làm mới)
6. ✅ **Double scroll fix** - Added `overflow-visible` to containers

**Best Practices:**
1. ✅ Always show selection count in button label
2. ✅ Confirmation dialog for destructive actions
3. ✅ **FIXED**: Allow selection of inactive items for bulk enable operations
4. ✅ Clear selection after bulk operation
5. ✅ Show detailed feedback (success count + error count)
6. ✅ Hide bulk buttons when no items selected
7. ✅ Batch processing with individual error handling
8. ✅ "Select all" respects filters (only visible items)
9. ✅ **NEW**: Search icon standardization across all tabs
10. ✅ **NEW**: Touch-friendly sizing (44px mobile, 40px desktop)

---

## 📊 Quick Reference Tables

### Touch Target Sizes

| Device | Minimum Size | Recommended | Usage |
|--------|-------------|-------------|-------|
| Mobile | 44px × 44px | 48px × 48px | Primary actions |
| Desktop | 32px × 32px | 40px × 40px | Secondary actions |
| Icon-only | 40px × 40px | 44px × 44px | Mobile all, Desktop icon buttons |

### Spacing Scale (8px Grid)

| Token | Value | Pixels | Usage |
|-------|-------|--------|-------|
| `gap-1` | 0.25rem | 4px | Tight spacing |
| `gap-2` | 0.5rem | 8px | **Standard gap** |
| `gap-3` | 0.75rem | 12px | Comfortable gap |
| `gap-4` | 1rem | 16px | Section spacing |
| `gap-6` | 1.5rem | 24px | Large spacing |
| `gap-8` | 2rem | 32px | Major sections |

### Dialog Max Widths

| Size | Class | Mobile | Desktop | Usage |
|------|-------|--------|---------|-------|
| Small | `max-w-[95vw] sm:max-w-sm` | 95vw | 384px | Confirmations |
| Medium | `max-w-[95vw] sm:max-w-md` | 95vw | 448px | Simple forms |
| Large | `max-w-[95vw] sm:max-w-lg` | 95vw | 512px | Standard forms |
| XLarge | `max-w-[95vw] sm:max-w-3xl lg:max-w-5xl` | 95vw | 768px→1024px | Complex forms |

---

## 🗂️ Pattern 9: Pagination & Sorting (Large Lists)

### Overview

**Use Case:** Candidate lists, asset tables, any dataset > 50 items
**Problem:** Loading all records causes performance issues, long scrolls, poor UX
**Solution:** Server-side pagination + client sorting with Vercel-style controls

**Current System Status:** ❌ NOT IMPLEMENTED
- Dashboard & TalentPool load ALL candidates into memory
- No `.limit()` or `.range()` in CandidateService queries
- Risk: 500+ candidates → browser lag/crash

---

### 9.1 Pagination Controls (MANDATORY)

**Standard Configuration:**
```typescript
// Default pagination settings
const PAGINATION_DEFAULTS = {
  pageSize: 20,           // Items per page (default)
  pageSizeOptions: [10, 20, 50, 100],
  maxPaginationButtons: 5 // Show max 5 page numbers
};
```

**UI Layout (Vercel Dashboard Style):**
```
┌─────────────────────────────────────────────────────┐
│ List Items (20 per page)                            │
└─────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────┐
│ Showing 21-40 of 247 results  [◀ 1 2 [3] 4 5 ▶]  📄 20/page │
└─────────────────────────────────────────────────────┘
```

**Implementation:**
```tsx
import { 
  Pagination, 
  PaginationContent, 
  PaginationItem, 
  PaginationLink, 
  PaginationNext, 
  PaginationPrevious,
  PaginationEllipsis 
} from "@/components/ui/pagination";

// State management
const [page, setPage] = useState(1);
const [pageSize, setPageSize] = useState(20);
const [totalCount, setTotalCount] = useState(0);
const totalPages = Math.ceil(totalCount / pageSize);

// Display info
const startItem = (page - 1) * pageSize + 1;
const endItem = Math.min(page * pageSize, totalCount);

// Pagination controls
<div className="flex items-center justify-between mt-6">
  {/* Left: Result count */}
  <div className="text-sm text-muted-foreground">
    Hiển thị {startItem}-{endItem} trong tổng số {totalCount} kết quả
  </div>

  {/* Center: Page navigation */}
  <Pagination>
    <PaginationContent>
      <PaginationItem>
        <PaginationPrevious
          onClick={() => setPage(p => Math.max(1, p - 1))}
          className={page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
        />
      </PaginationItem>

      {/* Generate page numbers */}
      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
        const pageNum = i + 1;
        return (
          <PaginationItem key={pageNum}>
            <PaginationLink
              onClick={() => setPage(pageNum)}
              isActive={page === pageNum}
              className="cursor-pointer"
            >
              {pageNum}
            </PaginationLink>
          </PaginationItem>
        );
      })}

      {totalPages > 5 && <PaginationEllipsis />}

      <PaginationItem>
        <PaginationNext
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          className={page === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
        />
      </PaginationItem>
    </PaginationContent>
  </Pagination>

  {/* Right: Page size selector */}
  <Select value={pageSize.toString()} onValueChange={(val) => {
    setPageSize(Number(val));
    setPage(1); // Reset to first page
  }}>
    <SelectTrigger className="w-[130px]">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="10">10 / trang</SelectItem>
      <SelectItem value="20">20 / trang</SelectItem>
      <SelectItem value="50">50 / trang</SelectItem>
      <SelectItem value="100">100 / trang</SelectItem>
    </SelectContent>
  </Select>
</div>
```

**Touch-Friendly Pagination (Mobile):**
```tsx
// Larger buttons for mobile
<Pagination className="sm:gap-1">
  <PaginationContent className="gap-1">
    <PaginationItem>
      <PaginationPrevious className="h-10 px-4 sm:h-9 sm:px-3" />
    </PaginationItem>
    {/* Page numbers */}
    <PaginationItem>
      <PaginationNext className="h-10 px-4 sm:h-9 sm:px-3" />
    </PaginationItem>
  </PaginationContent>
</Pagination>
```

**Advanced: Smart Page Numbers (GitHub Style):**
```tsx
// Show: [1] ... [5] [6] [7] ... [20] when on page 6
const getPageNumbers = (current: number, total: number): (number | 'ellipsis')[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  
  if (current <= 4) return [1, 2, 3, 4, 5, 'ellipsis', total];
  if (current >= total - 3) return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total];
  
  return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total];
};

{getPageNumbers(page, totalPages).map((pageNum, idx) => (
  pageNum === 'ellipsis' ? (
    <PaginationEllipsis key={`ellipsis-${idx}`} />
  ) : (
    <PaginationItem key={pageNum}>
      <PaginationLink
        onClick={() => setPage(pageNum as number)}
        isActive={page === pageNum}
      >
        {pageNum}
      </PaginationLink>
    </PaginationItem>
  )
))}
```

---

### 9.2 Sorting Controls

**Standard Sort Options:**
```typescript
// Sort configuration
interface SortOption {
  value: string;
  label: string;
  column: string;
  order: 'asc' | 'desc';
}

const SORT_OPTIONS: SortOption[] = [
  { value: 'date-desc', label: '🔽 Mới nhất', column: 'created_at', order: 'desc' },
  { value: 'date-asc', label: '🔼 Cũ nhất', column: 'created_at', order: 'asc' },
  { value: 'name-asc', label: '🔼 Tên (A → Z)', column: 'full_name', order: 'asc' },
  { value: 'name-desc', label: '🔽 Tên (Z → A)', column: 'full_name', order: 'desc' },
  { value: 'status-asc', label: '🔼 Trạng thái', column: 'status', order: 'asc' },
];
```

**UI Implementation:**
```tsx
// State
const [sortBy, setSortBy] = useState('created_at');
const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

// Sort dropdown
<Select
  value={`${sortBy}-${sortOrder}`}
  onValueChange={(val) => {
    const [column, order] = val.split('-');
    setSortBy(column);
    setSortOrder(order as 'asc' | 'desc');
    setPage(1); // Reset to first page on sort change
  }}
>
  <SelectTrigger className="w-[200px]">
    <ArrowUpDown className="mr-2 h-4 w-4" />
    <SelectValue placeholder="Sắp xếp..." />
  </SelectTrigger>
  <SelectContent>
    {SORT_OPTIONS.map(opt => (
      <SelectItem key={opt.value} value={opt.value}>
        {opt.label}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

**Table Header Sorting (Alternative Pattern):**
```tsx
// Clickable table headers
<TableHead
  className="cursor-pointer select-none hover:bg-muted/50"
  onClick={() => handleSort('full_name')}
>
  <div className="flex items-center gap-1">
    Họ tên
    {sortBy === 'full_name' && (
      sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
    )}
  </div>
</TableHead>

// Sort handler
const handleSort = (column: string) => {
  if (sortBy === column) {
    setSortOrder(order => order === 'asc' ? 'desc' : 'asc');
  } else {
    setSortBy(column);
    setSortOrder('asc');
  }
  setPage(1);
};
```

---

### 9.3 Service Layer Integration

**Updated Service Method:**
```typescript
// src/services/candidateService.ts

interface PaginationParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  statusFilter?: string;
  sourceFilter?: string;
}

interface PaginatedResult<T> {
  success: boolean;
  data?: T[];
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  error?: any;
}

static async getCandidatesWithApplications(
  params: PaginationParams = {}
): Promise<PaginatedResult<CandidateWithApplication>> {
  try {
    const {
      page = 1,
      pageSize = 20,
      sortBy = 'created_at',
      sortOrder = 'desc',
      search,
      statusFilter,
      sourceFilter
    } = params;

    // Calculate range for pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    console.log('🔍 Fetching candidates:', { page, pageSize, sortBy, sortOrder, from, to });

    // Build query with count
    let query = supabase
      .from("candidates")
      .select("*", { count: 'exact' })
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(from, to);

    // Apply filters
    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    const { data: candidates, count, error } = await query;

    if (error) throw error;

    // Fetch applications for paginated candidates
    if (candidates && candidates.length > 0) {
      const candidateIds = candidates.map(c => c.id);
      const { data: applications } = await supabase
        .from("applications")
        .select("*")
        .in("candidate_id", candidateIds)
        .order("created_at", { ascending: false });

      // Combine candidates with applications
      const candidatesWithApplications = candidates.map(candidate => ({
        ...candidate,
        application: applications?.find(app => app.candidate_id === candidate.id) || null
      }));

      return {
        success: true,
        data: candidatesWithApplications,
        total: count || 0,
        page,
        pageSize,
        totalPages: Math.ceil((count || 0) / pageSize)
      };
    }

    return {
      success: true,
      data: [],
      total: 0,
      page,
      pageSize,
      totalPages: 0
    };
  } catch (error) {
    console.error('❌ Error fetching candidates:', error);
    return { success: false, error };
  }
}
```

**Component Integration:**
```typescript
// Dashboard.tsx or TalentPool.tsx

const fetchCandidates = useCallback(async () => {
  try {
    setLoading(true);
    
    const result = await CandidateService.getCandidatesWithApplications({
      page,
      pageSize,
      sortBy,
      sortOrder,
      search: searchTerm,
      statusFilter,
      sourceFilter
    });

    if (result.success && result.data) {
      setCandidates(result.data);
      setTotalCount(result.total || 0);
      setTotalPages(result.totalPages || 0);
    }
  } catch (error) {
    toast({ title: "Lỗi", description: "Không thể tải dữ liệu" });
  } finally {
    setLoading(false);
  }
}, [page, pageSize, sortBy, sortOrder, searchTerm, statusFilter, sourceFilter]);

// Re-fetch when dependencies change
useEffect(() => {
  fetchCandidates();
}, [fetchCandidates]);
```

---

### 9.4 URL State Persistence (Optional)

**Benefits:**
- Shareable URLs with pagination state
- Browser back/forward works correctly
- Refresh preserves user's view

**Implementation:**
```typescript
import { useSearchParams } from 'react-router-dom';

const [searchParams, setSearchParams] = useSearchParams();

// Initialize from URL on mount
useEffect(() => {
  const pageParam = searchParams.get('page');
  const pageSizeParam = searchParams.get('pageSize');
  const sortByParam = searchParams.get('sortBy');
  const sortOrderParam = searchParams.get('sortOrder');

  if (pageParam) setPage(Number(pageParam));
  if (pageSizeParam) setPageSize(Number(pageSizeParam));
  if (sortByParam) setSortBy(sortByParam);
  if (sortOrderParam) setSortOrder(sortOrderParam as 'asc' | 'desc');
}, []);

// Sync to URL when state changes
useEffect(() => {
  const params = new URLSearchParams(searchParams);
  params.set('page', page.toString());
  params.set('pageSize', pageSize.toString());
  params.set('sortBy', sortBy);
  params.set('sortOrder', sortOrder);
  setSearchParams(params, { replace: true });
}, [page, pageSize, sortBy, sortOrder]);
```

---

### 9.5 Performance Standards

**Target Metrics:**

| Metric | Target | Critical | Notes |
|--------|--------|----------|-------|
| **Initial Load (20 items)** | < 500ms | < 1s | First page load |
| **Page Change** | < 200ms | < 500ms | Navigate to next/prev page |
| **Sort Change** | < 300ms | < 700ms | Change sort order |
| **Search + Filter** | < 400ms | < 1s | Combined operations |
| **Memory Usage (500 total)** | < 50MB | < 100MB | Only 20 items in memory |

**Measurement:**
```typescript
// Performance monitoring
const startTime = performance.now();

await fetchCandidates();

const loadTime = performance.now() - startTime;
console.log(`⏱️ Load time: ${loadTime.toFixed(2)}ms`);

// Memory usage (Chrome DevTools)
if (performance.memory) {
  console.log(`💾 Memory: ${(performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`);
}
```

---

### 9.6 Loading States & Skeletons

**Pagination Loading:**
```tsx
{loading ? (
  <div className="space-y-2">
    {Array.from({ length: pageSize }).map((_, i) => (
      <div key={i} className="h-20 bg-muted animate-pulse rounded" />
    ))}
  </div>
) : (
  <div className="space-y-2">
    {candidates.map(candidate => (
      <CandidateCard key={candidate.id} candidate={candidate} />
    ))}
  </div>
)}
```

**Smooth Transitions:**
```tsx
// Disable controls during loading
<Button
  onClick={() => setPage(p => p + 1)}
  disabled={loading || page >= totalPages}
>
  Next
</Button>

// Visual feedback
{loading && (
  <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
    <Loader2 className="h-6 w-6 animate-spin" />
  </div>
)}
```

---

### 9.7 Empty States & Edge Cases

**No Results:**
```tsx
{!loading && candidates.length === 0 && (
  <div className="text-center py-12">
    <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
    <h3 className="text-lg font-semibold mb-2">Không tìm thấy ứng viên</h3>
    <p className="text-muted-foreground mb-4">
      {searchTerm ? 'Thử tìm kiếm với từ khóa khác' : 'Chưa có ứng viên nào trong hệ thống'}
    </p>
    <Button onClick={() => setShowAddDialog(true)}>
      <Plus className="mr-2 h-4 w-4" />
      Thêm ứng viên đầu tiên
    </Button>
  </div>
)}
```

**Last Page Partial Results:**
```tsx
// Handle when last page has fewer items than pageSize
const itemsOnPage = candidates.length;
const expectedItems = page === totalPages 
  ? totalCount - (page - 1) * pageSize 
  : pageSize;

// Display: "Showing 41-47 of 47 results" (7 items on last page)
```

**Invalid Page Numbers:**
```tsx
// Validate page parameter from URL
useEffect(() => {
  if (page < 1) setPage(1);
  if (totalPages > 0 && page > totalPages) setPage(totalPages);
}, [page, totalPages]);
```

---

### 9.8 Real-World Examples

**Files to Update:**
- ✅ `src/services/candidateService.ts` - Add pagination params
- ✅ `src/pages/Dashboard.tsx` - Implement pagination UI
- ✅ `src/pages/TalentPool.tsx` - Implement pagination UI
- ⚠️ `src/pages/ImprovedDashboard.tsx` - If used instead of Dashboard

**Reference Implementations:**
- Vercel Dashboard: https://vercel.com/dashboard
- GitHub PR List: Pagination + Filters + Sort
- Linear Issues: Clean pagination controls

---

### 9.9 Best Practices

**✅ DO:**
1. Always paginate lists > 50 items
2. Use server-side pagination (`.range()` in Supabase)
3. Reset to page 1 when changing filters/search/sort
4. Show "Showing X-Y of Z results"
5. Disable navigation buttons at boundaries
6. Provide page size options (10/20/50/100)
7. Default to 20 items per page
8. Use loading skeletons during transitions
9. Persist state in URL for shareability
10. Measure and optimize performance

**❌ DON'T:**
1. Load all records without pagination (> 50 items)
2. Use infinite scroll for data that needs jumping
3. Show pagination if total items < pageSize
4. Allow page > totalPages
5. Forget to clear selection on page change
6. Use client-side pagination for large datasets
7. Skip loading states (causes layout shift)
8. Hardcode page sizes (make configurable)

---

### 9.10 Testing Checklist

**Functional Tests:**
- [ ] Navigate to next/previous page
- [ ] Jump to specific page number
- [ ] Change page size (triggers refetch)
- [ ] Sort by different columns
- [ ] Filter + Sort + Pagination combined
- [ ] Search resets to page 1
- [ ] Last page shows partial results correctly
- [ ] Empty state when no results
- [ ] URL state persistence (refresh, back/forward)

**Performance Tests:**
- [ ] Load time < 500ms for 20 items
- [ ] Page change < 200ms
- [ ] Memory usage acceptable with 500+ total records
- [ ] No memory leaks on repeated navigation

**Edge Cases:**
- [ ] Page 1 when total = 0
- [ ] Single page when total < pageSize
- [ ] Navigate beyond totalPages (blocked)
- [ ] Invalid URL params (reset to defaults)
- [ ] Concurrent filter changes
- [ ] Rapid page changes (debouncing)

---

**Version:** 2.3.0  
**Last Updated:** 2025-11-10  
**Based on:** [Vercel Design Guidelines](https://vercel.com/design/guidelines)
**Framework:** React + Tailwind CSS + shadcn/ui
**New in 2.0:** Component patterns, real-world examples, responsive best practices
**New in 2.1:** Bulk operations pattern (selection, batch delete/toggle)
**New in 2.2:** ✨ **Pagination & Sorting pattern (large lists, performance optimization)**
**New in 2.3:** ✅ **PATTERN 8 FULLY IMPLEMENTED** - Complete Master Data Management system with standardized UI across all 9 tabs, checkbox selection fixes, search standardization, email template enhancements, and double scroll fix