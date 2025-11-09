# 📖 UI Font Standards & Typography Guide

## 🎯 Mục đích
Đảm bảo tính nhất quán về typography trong toàn bộ ứng dụng Master Data Management.

## 📐 Font Size Standards

### Table Components

#### TableCell - Cột Code/Mã
```tsx
<TableCell className="font-mono text-sm">{item.code}</TableCell>
```
- **Font**: Monospace (font-mono)
- **Size**: Small (text-sm) 
- **Sử dụng**: Mã định danh, employee_code, position_code, department_code

#### TableCell - Cột Name/Tên chính
```tsx
<TableCell className="font-medium">{item.name}</TableCell>
```
- **Font**: Medium weight (font-medium)
- **Size**: Default (không cần text-sm)
- **Sử dụng**: Tên chính, label, full_name, position_name

#### TableCell - Cột thông tin phụ
```tsx
<TableCell>{item.description}</TableCell>
```
- **Font**: Default weight
- **Size**: Default
- **Sử dụng**: Description, notes, các thông tin phụ

#### TableCell - Cột số
```tsx
<TableCell className="text-sm">{item.sort_order}</TableCell>
```
- **Font**: Default weight
- **Size**: Small (text-sm)
- **Sử dụng**: sort_order, priority, counts

### Badge Components
```tsx
<Badge variant={item.is_active ? 'default' : 'secondary'}>
  <Icon className="h-3 w-3" />
  {text}
</Badge>
```
- **Icon Size**: h-3 w-3 (12px)
- **Text**: Default size

### Button Components
```tsx
<Button size="sm" className="min-h-[40px]">
  <Icon className="h-4 w-4" />
  Text
</Button>
```
- **Size**: sm (small)
- **Min Height**: 40px (touch-friendly)
- **Icon Size**: h-4 w-4 (16px)

### Input & Select Components
```tsx
<Input placeholder="Tìm kiếm..." className="pl-10" />
<SelectTrigger className="w-48">
```
- **Search Input**: Left padding pl-10 (for search icon)
- **Select Width**: w-48 (192px) for consistent dropdown widths

### Icons in Search
```tsx
<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
```
- **Size**: h-4 w-4 (16px)
- **Position**: Absolute left-3, centered vertically
- **Color**: text-muted-foreground

## 🎨 Color Standards

### Status Colors
- **Active/Hoạt động**: `variant="default"` (blue)
- **Inactive/Không hoạt động**: `variant="secondary"` (gray)
- **Destructive/Delete**: `variant="destructive"` (red)

### Background Colors
- **Selection Toolbar**: `bg-blue-50 border-blue-200`
- **Card Headers**: `bg-blue-50 rounded-lg border-blue-200`

## 📱 Responsive Standards

### Touch Targets
- **Mobile**: `min-h-[44px]` (minimum 44px)
- **Desktop**: `min-h-[40px]` (minimum 40px)

### Breakpoints
- **Mobile First**: Default mobile layout
- **Desktop**: `md:` prefix for desktop adjustments
- **Flex Layout**: `flex-col md:flex-row` for responsive forms

## 🔍 Filter UI Standards

### Search Input Pattern
```tsx
<div className="flex-1 relative">
  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
  <Input
    placeholder="Tìm kiếm [entity]..."
    value={searchValue}
    onChange={(e) => setSearchValue(e.target.value)}
    className="pl-10"
  />
</div>
```

### Status Filter Pattern
```tsx
<Select value={statusFilter} onValueChange={setStatusFilter}>
  <SelectTrigger className="w-48">
    <SelectValue placeholder="Trạng thái" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="all">Tất cả ({totalCount})</SelectItem>
    <SelectItem value="active">Hoạt động ({activeCount})</SelectItem>
    <SelectItem value="inactive">Không hoạt động ({inactiveCount})</SelectItem>
  </SelectContent>
</Select>
```

## ✅ Implementation Examples

### Gender Tab ✓
- Code: `font-mono text-sm`
- Label: `font-medium`
- Search + Status filter implemented

### Location Tab ✓  
- Code: `font-mono text-sm`
- Label: `font-medium`
- Search + Status filter implemented

### Department Tab ✓
- Code: `font-mono text-sm` 
- Name: `font-medium`
- Search + Status filter implemented

### Interviewer Tab ✓
- Employee Code: `font-mono text-sm`
- Full Name: `font-medium`
- Search + Status + Department filter implemented

### Positions Tab ✓ (Reference)
- Position Code: `font-mono text-sm`
- Position Name: `font-medium`
- Complete filter implementation with search + status + department

## 🔄 Maintenance

### When adding new tabs:
1. ✅ Apply font standards from this guide
2. ✅ Implement consistent filter UI pattern
3. ✅ Use standard badge variants
4. ✅ Ensure touch-friendly button sizes
5. ✅ Test on mobile and desktop

### When modifying existing tabs:
1. ✅ Verify font consistency with this guide
2. ✅ Check filter functionality
3. ✅ Ensure responsive design works
4. ✅ Update this document if standards change

---
**Last Updated**: November 9, 2025  
**Version**: 1.0.0  
**Status**: ✅ Fully Implemented across all Master Data tabs