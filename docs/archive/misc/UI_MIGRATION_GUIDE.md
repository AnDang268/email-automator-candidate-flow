# 🎨 UI MIGRATION GUIDE - Áp dụng Design System

**Version:** 1.0.0
**Date:** 2025-10-01
**Purpose:** Hướng dẫn migration UI pages sang Design System chuẩn

---

## 🎯 OVERVIEW

Guide này hướng dẫn cách cập nhật tất cả pages để sử dụng:
1. ✅ Header màu đỏ chuẩn (gradient red)
2. ✅ Action buttons màu trắng với text đỏ
3. ✅ Background và spacing nhất quán

---

## 📋 CHECKLIST - Pages cần cập nhật

### ✅ Completed
- [x] `PageHeader` component - Updated với `header-background-red` class
- [x] `HeaderActionButton` component - Created
- [x] CSS utilities - Added to `index.css`

### ⏳ To Update
**Priority 1 - Main Pages:**
- [ ] `Dashboard.tsx` - HR Dashboard
- [ ] `AssetManagement.tsx` - Asset management
- [ ] `ContractManagement.tsx` - Contract management (has import/export)
- [ ] `UserResourceManagement.tsx` - User resources
- [ ] `NetworkInfrastructureManagement.tsx` - Network devices

**Priority 2 - Voting Pages:**
- [ ] `Voting/VotingDashboard.tsx`
- [ ] `Voting/ImprovedVotingDashboard.tsx`
- [ ] `Voting/JudgeScoring.tsx`
- [ ] `Voting/VotingAdmin.tsx`
- [ ] `Voting/VotingResults.tsx`

**Priority 3 - Other Pages:**
- [ ] `ImprovedDashboard.tsx`
- [ ] `TalentPool.tsx`
- [ ] `UserManagement.tsx`
- [ ] `SystemAdmin.tsx`
- [ ] Email pages
- [ ] Admin pages

---

## 🔄 MIGRATION STEPS

### Step 1: Import Header Action Button

**Before:**
```tsx
import { Button } from "@/components/ui/button";
```

**After:**
```tsx
import { Button } from "@/components/ui/button";
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";
```

### Step 2: Update PageHeader Usage

**Before:**
```tsx
<PageHeader
  title="Dashboard"
  description="Quản lý ứng viên"
  actions={
    <>
      <Button variant="outline" className="bg-white text-red-600">
        <Plus className="h-4 w-4 mr-2" />
        Thêm ứng viên
      </Button>
    </>
  }
/>
```

**After:**
```tsx
<PageHeader
  title="📊 HR Management Dashboard"
  description="Quản lý ứng viên và quy trình tuyển dụng hiệu quả"
  actions={
    <HeaderActionButtonGroup>
      <HeaderActionButton icon={Plus} onClick={() => setShowAddDialog(true)}>
        Thêm ứng viên
      </HeaderActionButton>
      <HeaderActionButton icon={Upload} onClick={() => setShowImportDialog(true)}>
        Import CV
      </HeaderActionButton>
      <HeaderActionButton icon={Download} onClick={() => setShowExportDialog(true)}>
        Export báo cáo
      </HeaderActionButton>
    </HeaderActionButtonGroup>
  }
/>
```

### Step 3: Remove Old Button Styling

**Before:**
```tsx
<Button
  variant="outline"
  className="bg-white text-red-600 border-red-500 hover:bg-red-50"
  onClick={handleClick}
>
  <Plus className="h-4 w-4 mr-2" />
  Add Item
</Button>
```

**After:**
```tsx
<HeaderActionButton icon={Plus} onClick={handleClick}>
  Add Item
</HeaderActionButton>
```

### Step 4: Update Card Backgrounds

**Before:**
```tsx
<Card className="bg-gradient-to-br from-blue-50 to-indigo-50">
  {/* Content */}
</Card>
```

**After:**
```tsx
<Card className="card-standard">
  {/* Content */}
</Card>
```

### Step 5: Update Page Container

**Before:**
```tsx
<div className="container mx-auto p-6">
  {/* Content */}
</div>
```

**After:**
```tsx
<ResponsiveContainer className="page-background">
  {/* Content */}
</ResponsiveContainer>
```

---

## 📝 DETAILED EXAMPLES

### Example 1: Dashboard Page

**File:** `src/pages/Dashboard.tsx`

**Changes needed:**
```tsx
// 1. Add imports
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";

// 2. Update PageHeader
<PageHeader
  title="📊 HR Management Dashboard"
  description="Quản lý ứng viên và quy trình tuyển dụng hiệu quả"
  actions={
    <HeaderActionButtonGroup>
      <HeaderActionButton
        icon={Plus}
        onClick={() => setShowAddDialog(true)}
        disabled={!can('create', 'candidate')}
      >
        Thêm ứng viên
      </HeaderActionButton>

      <HeaderActionButton
        icon={Upload}
        onClick={() => setShowImportDialog(true)}
        disabled={!can('import', 'candidate')}
      >
        Import CV
      </HeaderActionButton>

      <HeaderActionButton
        icon={Download}
        onClick={() => setShowExportDialog(true)}
      >
        Export báo cáo
      </HeaderActionButton>

      {selectedCandidates.length > 0 && (
        <HeaderActionButton
          icon={Mail}
          onClick={() => setShowBulkEmailDialog(true)}
        >
          Gửi email ({selectedCandidates.length})
        </HeaderActionButton>
      )}
    </HeaderActionButtonGroup>
  }
/>

// 3. Wrap main content
<ResponsiveContainer className="page-background py-6">
  <div className="space-y-6">
    {/* Stats cards */}
    <ResponsiveGrid cols={{ base: 1, sm: 2, lg: 4 }}>
      <StatsCard
        title="Total Candidates"
        value={stats.total}
        icon={<Users />}
        onClick={() => handleStatClick('total')}
      />
      {/* More stats */}
    </ResponsiveGrid>

    {/* Main content card */}
    <Card className="card-standard">
      <CardHeader>
        <CardTitle>Danh sách ứng viên</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Content */}
      </CardContent>
    </Card>
  </div>
</ResponsiveContainer>
```

### Example 2: Asset Management Page

**File:** `src/pages/AssetManagement.tsx`

```tsx
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";
import { Plus, Upload, Download, FileText, Printer } from "lucide-react";

export default function AssetManagement() {
  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="💼 Quản Lý Tài Sản IT"
          description="Quản lý toàn diện tài sản công nghệ thông tin và thiết bị"
          actions={
            <HeaderActionButtonGroup>
              <HeaderActionButton icon={Plus} onClick={handleAdd}>
                Thêm tài sản
              </HeaderActionButton>
              <HeaderActionButton icon={FileText} onClick={handleTemplate}>
                Tải template
              </HeaderActionButton>
              <HeaderActionButton icon={Upload} onClick={handleImport}>
                Import Excel
              </HeaderActionButton>
              <HeaderActionButton icon={Download} onClick={handleExport}>
                Export CSV
              </HeaderActionButton>
              <HeaderActionButton icon={Printer} onClick={handlePrint}>
                In báo cáo
              </HeaderActionButton>
            </HeaderActionButtonGroup>
          }
        />

        {/* Stats section */}
        <ResponsiveGrid cols={{ base: 1, sm: 2, lg: 4 }}>
          <StatsCard
            title="Tổng tài sản"
            value={stats.total}
            icon={<Package />}
          />
          <StatsCard
            title="Đang sử dụng"
            value={stats.active}
            icon={<CheckCircle className="text-green-600" />}
          />
          <StatsCard
            title="Bảo trì"
            value={stats.maintenance}
            icon={<Wrench className="text-yellow-600" />}
          />
          <StatsCard
            title="Ngừng dùng"
            value={stats.retired}
            icon={<XCircle className="text-red-600" />}
          />
        </ResponsiveGrid>

        {/* Asset manager component */}
        <BasicAssetsManager />
      </div>
    </ResponsiveContainer>
  );
}
```

### Example 3: Contract Management Page

**File:** `src/pages/ContractManagement.tsx`

```tsx
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";
import { Plus, FileText, Upload, Download, Printer } from "lucide-react";

export default function ContractManagement() {
  const { profile } = useAuth();

  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="📄 Quản Lý Hợp Đồng & Dịch Vụ"
          description="Hệ thống quản lý hợp đồng mua sắm, dịch vụ, bảo trì và các cam kết pháp lý toàn diện"
          metadata={[
            { label: "Người dùng", value: profile?.email || "Unknown" },
            { label: "Quyền", value: profile?.role || "user" },
            { label: "Module", value: "Contract Management" }
          ]}
          actions={
            <HeaderActionButtonGroup>
              <HeaderActionButton icon={Plus} onClick={handleAddContract}>
                Thêm hợp đồng
              </HeaderActionButton>
              <HeaderActionButton icon={FileText} onClick={handleDownloadTemplate}>
                Tải template
              </HeaderActionButton>
              <HeaderActionButton icon={Upload} onClick={handleImport}>
                Import CSV
              </HeaderActionButton>
              <HeaderActionButton icon={Download} onClick={handleExport}>
                Export CSV
              </HeaderActionButton>
              <HeaderActionButton icon={Printer} onClick={handlePrint}>
                In báo cáo
              </HeaderActionButton>
            </HeaderActionButtonGroup>
          }
        />

        <ContractsManager />
      </div>
    </ResponsiveContainer>
  );
}
```

---

## 🎨 CSS UTILITIES REFERENCE

### Available Classes

```css
/* Button styling */
.header-action-button          /* Standardized header action button */
.header-button-secondary       /* Legacy - maps to header-action-button */
.header-button-outline         /* Legacy - maps to header-action-button */

/* Page layout */
.page-background               /* Light gray background (bg-gray-50) */
.card-standard                 /* White card with border (bg-white border-gray-200) */
.header-background-red         /* Red gradient header background */
```

### Usage Examples

```tsx
// Header action button (automatic via component)
<HeaderActionButton icon={Plus}>Add</HeaderActionButton>

// Or manually with class
<Button className="header-action-button">
  <Plus className="h-4 w-4 mr-2" />
  Add
</Button>

// Page background
<div className="page-background">
  <ResponsiveContainer>
    {/* Content */}
  </ResponsiveContainer>
</div>

// Standard card
<Card className="card-standard">
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    Content
  </CardContent>
</Card>
```

---

## 🔍 TESTING CHECKLIST

For each migrated page, verify:

### Visual Tests
- [ ] Header background is red gradient
- [ ] Header title is white and readable
- [ ] Action buttons are white with red text
- [ ] Button hover state shows light red background (Red-50)
- [ ] Icons are red and visible
- [ ] Page background is light gray (Gray-50)
- [ ] Cards are white with gray borders
- [ ] Stats cards have proper colors
- [ ] No mixed color schemes

### Functional Tests
- [ ] All buttons are clickable
- [ ] Hover states work correctly
- [ ] Active/focus states are visible
- [ ] Disabled state shows properly
- [ ] Icons render correctly
- [ ] Responsive layout works on mobile
- [ ] No console errors
- [ ] Performance is good

### Accessibility Tests
- [ ] Contrast ratio meets WCAG AA (min 4.5:1)
- [ ] Buttons have proper ARIA labels
- [ ] Keyboard navigation works
- [ ] Screen reader compatible
- [ ] Focus indicators are visible

---

## 📊 PROGRESS TRACKING

### Completion Status

| Page | Status | Priority | Notes |
|------|--------|----------|-------|
| PageHeader component | ✅ Done | Critical | Base component |
| HeaderActionButton | ✅ Done | Critical | New component |
| Dashboard.tsx | ⏳ Todo | P1 | Main page |
| AssetManagement.tsx | ⏳ Todo | P1 | - |
| ContractManagement.tsx | ⏳ Todo | P1 | Has import/export |
| UserResourceManagement.tsx | ⏳ Todo | P1 | - |
| NetworkInfrastructureManagement.tsx | ⏳ Todo | P1 | - |
| VotingDashboard.tsx | ⏳ Todo | P2 | - |
| VotingAdmin.tsx | ⏳ Todo | P2 | - |
| TalentPool.tsx | ⏳ Todo | P3 | - |
| UserManagement.tsx | ⏳ Todo | P3 | - |
| SystemAdmin.tsx | ⏳ Todo | P3 | - |

---

## 🚨 COMMON ISSUES & SOLUTIONS

### Issue 1: Buttons still show old colors
**Cause:** CSS specificity conflict
**Solution:** Use `!important` in utility classes or ensure `header-action-button` class is applied

### Issue 2: Icons not showing red color
**Cause:** Icon color not inheriting
**Solution:** Icons inherit from parent text color automatically with `.header-action-button *` rule

### Issue 3: Header background not gradient
**Cause:** Inline style or conflicting class
**Solution:** Remove inline `style=` and use `.header-background-red` class

### Issue 4: Mobile layout broken
**Cause:** Missing responsive classes
**Solution:** Use `ResponsiveContainer` and `ResponsiveGrid` components

---

## 📚 RELATED DOCUMENTATION

- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) - Complete design system reference
- [CODE_CONVENTIONS.md](CODE_CONVENTIONS.md) - Coding standards
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) - Project structure
- [CLAUDE_CODE_RULES.md](CLAUDE_CODE_RULES.md) - Development rules

---

## 🔄 MIGRATION WORKFLOW

1. **Read this guide** thoroughly
2. **Pick a page** from the todo list
3. **Apply Step 1-5** from Migration Steps
4. **Test thoroughly** using Testing Checklist
5. **Mark as complete** in Progress Tracking
6. **Commit changes** with message: `🎨 UI: Standardize [PageName] with design system`
7. **Move to next page**

---

**Last Updated:** 2025-10-01
**Maintained by:** Development Team
