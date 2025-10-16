# 🎨 DESIGN SYSTEM - README

**KTT HR Management System Design Standards**
**Version:** 1.0.0 | **Status:** ✅ Active & Enforced

---

## 📖 QUICK START

### For Developers
Khi tạo page mới hoặc sửa page cũ, **LUÔN LUÔN** làm theo:

```tsx
import { PageHeader, ResponsiveContainer } from "@/components/ui/responsive-layout";
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";

export default function YourPage() {
  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        {/* Header với background đỏ */}
        <PageHeader
          title="📊 Tên Page"
          description="Mô tả ngắn gọn"
          actions={
            <HeaderActionButtonGroup>
              <HeaderActionButton icon={Plus} onClick={handleAdd}>
                Thêm mới
              </HeaderActionButton>
              <HeaderActionButton icon={Download} onClick={handleExport}>
                Export
              </HeaderActionButton>
            </HeaderActionButtonGroup>
          }
        />

        {/* Content với background trắng */}
        <Card className="card-standard">
          <CardHeader>
            <CardTitle>Nội dung</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Your content */}
          </CardContent>
        </Card>
      </div>
    </ResponsiveContainer>
  );
}
```

---

## 🚨 QUY TẮC BẮT BUỘC

### 1. Header (MANDATORY)
```
✅ LUÔN dùng: <PageHeader /> component
✅ Background: Tự động màu đỏ gradient
✅ Title: Text trắng
✅ Buttons: Dùng HeaderActionButton
❌ KHÔNG được: Tự tạo header với màu khác
```

### 2. Action Buttons (MANDATORY)
```
✅ LUÔN dùng: <HeaderActionButton /> component
✅ Màu: Trắng background, đỏ text
✅ Icon: Truyền component, không phải JSX
❌ KHÔNG được: <Button variant="outline"> với style tự chọn
```

### 3. Page Layout (MANDATORY)
```
✅ LUÔN dùng: <ResponsiveContainer className="page-background">
✅ Background: Gray-50
✅ Spacing: space-y-6
❌ KHÔNG được: Tự tạo container với màu khác
```

### 4. Cards (MANDATORY)
```
✅ LUÔN dùng: <Card className="card-standard">
✅ Background: Trắng
✅ Border: Gray-200
❌ KHÔNG được: Card với background màu khác
```

---

## 📚 TÀI LIỆU CHI TIẾT

### Design System
📖 [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- Hệ thống màu sắc đầy đủ
- Typography hierarchy
- Component patterns
- DO's and DON'Ts

### Dialog & Form Standards ✨ NEW
📖 [DIALOG_STANDARDS.md](./DIALOG_STANDARDS.md)
- Dialog size guidelines (max-w-2xl default)
- Button variant standards
- Form field patterns
- Loading states & validation
- Complete examples

### Migration Guide
📖 [UI_MIGRATION_GUIDE.md](./UI_MIGRATION_GUIDE.md)
- Hướng dẫn migrate từng bước
- Code examples trước/sau
- Testing checklist
- Common issues & solutions

### Project Structure
📖 [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)
- Cấu trúc thư mục
- Component descriptions
- Service descriptions
- Database schema

### Completion Report
📖 [UI_MIGRATION_COMPLETE.md](./UI_MIGRATION_COMPLETE.md)
- Pages đã migrate
- Statistics
- Lessons learned

---

## ✅ EXAMPLES - Các page đã áp dụng

### 1. Dashboard (Full Implementation)
**File:** `src/pages/Dashboard.tsx`
- ✅ Red gradient header
- ✅ HeaderActionButton với icons
- ✅ Conditional rendering
- ✅ Permission checks
- ✅ Page background

### 2. Asset Management
**File:** `src/pages/AssetManagement.tsx`
- ✅ Red gradient header
- ✅ Metadata display
- ✅ Page background

### 3-5. Other Management Pages
- ✅ ContractManagement.tsx
- ✅ UserResourceManagement.tsx
- ✅ NetworkInfrastructureManagement.tsx

---

## 🎨 COLOR REFERENCE

### Primary Colors
```css
Brand Red (Primary):
--red-50:  #fef2f2  /* Button hover background */
--red-600: #dc2626  /* Button text, primary brand */
--red-700: #b91c1c  /* Header gradient, hover text */

Background:
--gray-50:  #fafafa /* Page background */
--gray-100: #f5f5f5 /* Card hover */

Card:
--white: #ffffff    /* Card background */
--gray-200: #e5e5e5 /* Card border */
```

### Header Gradient
```css
background: linear-gradient(to right, #970707, #b91c1c, #970707);
```

---

## 🔧 COMPONENTS REFERENCE

### HeaderActionButton
```tsx
// Basic usage
<HeaderActionButton icon={Plus} onClick={handleClick}>
  Action Text
</HeaderActionButton>

// With permission check
{can('create', 'resource') && (
  <HeaderActionButton icon={Plus} onClick={handleAdd}>
    Thêm mới
  </HeaderActionButton>
)}

// Conditional rendering
{selectedItems.length > 0 && (
  <HeaderActionButton icon={Mail} onClick={handleBulkEmail}>
    Gửi email ({selectedItems.length})
  </HeaderActionButton>
)}
```

### PageHeader
```tsx
<PageHeader
  title="📊 Page Title"
  description="Page description"
  metadata={[
    { label: "User", value: profile?.email },
    { label: "Role", value: profile?.role }
  ]}
  actions={
    <HeaderActionButtonGroup>
      {/* Your buttons */}
    </HeaderActionButtonGroup>
  }
/>
```

---

## ❌ COMMON MISTAKES

### Mistake 1: Wrong Button Style
```tsx
// ❌ WRONG
<Button variant="outline" className="bg-blue-500 text-white">
  Action
</Button>

// ✅ CORRECT
<HeaderActionButton icon={Plus} onClick={handleClick}>
  Action
</HeaderActionButton>
```

### Mistake 2: Wrong Background
```tsx
// ❌ WRONG
<div className="bg-gradient-to-br from-blue-50 to-indigo-100">

// ✅ CORRECT
<ResponsiveContainer className="page-background">
```

### Mistake 3: Custom Header Color
```tsx
// ❌ WRONG
<div className="bg-blue-600 text-white">
  <h1>Title</h1>
</div>

// ✅ CORRECT
<PageHeader title="Title" />
```

### Mistake 4: Passing Icon as JSX
```tsx
// ❌ WRONG
<HeaderActionButton icon={<Plus />}>

// ✅ CORRECT
<HeaderActionButton icon={Plus}>
```

---

## 🧪 TESTING CHECKLIST

Trước khi commit, kiểm tra:
- [ ] Header màu đỏ gradient
- [ ] Buttons trắng với text đỏ
- [ ] Background page màu gray-50
- [ ] Cards trắng với border gray
- [ ] Hover states hoạt động
- [ ] Icons hiển thị đúng màu
- [ ] Responsive trên mobile
- [ ] Không có console errors

---

## 📞 SUPPORT

### Có vấn đề?
1. Đọc [UI_MIGRATION_GUIDE.md](./UI_MIGRATION_GUIDE.md)
2. Xem examples trong pages đã migrate
3. Check [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
4. Tham khảo [UI_MIGRATION_COMPLETE.md](./UI_MIGRATION_COMPLETE.md)

### Cần thêm component?
1. Check existing components in `src/components/ui/`
2. Follow naming conventions in [CODE_CONVENTIONS.md](./CODE_CONVENTIONS.md)
3. Apply design system standards
4. Document trong code

---

## 🔄 MAINTENANCE

### Khi nào cập nhật Design System?
- Có component pattern mới
- Có feedback từ user
- Cần thêm màu sắc
- Performance optimization needed

### Process cập nhật:
1. Discuss với team
2. Update [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
3. Update components
4. Update documentation
5. Migrate existing pages if needed
6. Commit với message rõ ràng

---

## 🎯 ENFORCEMENT

Design system này là **MANDATORY** cho:
- ✅ Tất cả pages mới
- ✅ Tất cả pages được sửa
- ✅ Tất cả components mới
- ✅ Code reviews

**Claude Code sẽ nhắc nhở nếu không tuân thủ!**

---

## 📊 STATUS

### Completed (Priority 1)
- ✅ Dashboard
- ✅ AssetManagement
- ✅ ContractManagement
- ✅ UserResourceManagement
- ✅ NetworkInfrastructureManagement

### Pending (Priority 2)
- ⏳ Manager components
- ⏳ Voting pages
- ⏳ Email pages
- ⏳ Admin pages

### Total Progress
```
Foundation:     100% ✅
Priority 1:     100% ✅ (5/5 pages)
Priority 2:     0%   ⏳ (0/10 pages)
Priority 3:     0%   ⏳ (0/23 pages)
Overall:        13%  ⏳ (5/38 pages)
```

---

**Remember:** Consistency is key! 🎨

**Last Updated:** 2025-10-01
**Version:** 1.0.0
**Status:** ✅ Active & Enforced
