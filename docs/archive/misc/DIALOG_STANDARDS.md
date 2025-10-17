# 📋 DIALOG & FORM STANDARDS

**KTT HR Management System**
**Version:** 1.0.0 | **Status:** ✅ Active & Enforced

---

## 🎯 OVERVIEW

Quy chuẩn cho tất cả Dialog/Modal/Form trong hệ thống để đảm bảo:
- ✅ Size nhất quán
- ✅ Button styling chuẩn
- ✅ Layout responsive
- ✅ UX tốt

---

## 📏 DIALOG SIZE (MANDATORY)

### Default Size
```tsx
<DialogContent>
  {/* Default: max-w-2xl (672px) */}
  {/* Auto scrollable with max-h-[90vh] */}
</DialogContent>
```

### Custom Sizes (When Needed)
```tsx
// Small dialog (confirmation, simple forms)
<DialogContent className="max-w-md">

// Medium dialog (default - already applied)
<DialogContent> {/* max-w-2xl */}

// Large dialog (complex forms, tables)
<DialogContent className="max-w-4xl">

// Extra large (wizards, multi-step)
<DialogContent className="max-w-6xl">
```

### ❌ DON'T
```tsx
// ❌ WRONG - Don't override to smaller unless necessary
<DialogContent className="sm:max-w-[500px]">

// ❌ WRONG - Don't use arbitrary sizes
<DialogContent className="max-w-[750px]">
```

---

## 🔘 DIALOG BUTTONS (MANDATORY)

### Standard Button Pattern

```tsx
<DialogFooter>
  {/* Secondary Action (Cancel/Hủy/Đóng) */}
  <Button
    type="button"
    variant="ghost"
    onClick={() => onClose()}
    disabled={isLoading}
  >
    Hủy
  </Button>

  {/* Primary Action (Save/Tạo/Cập nhật) */}
  <Button
    type="submit"
    disabled={isLoading}
  >
    {isLoading ? (
      <>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Đang xử lý...
      </>
    ) : (
      <>
        <Save className="mr-2 h-4 w-4" />
        Lưu
      </>
    )}
  </Button>
</DialogFooter>
```

### Button Variants by Action Type

#### 1. Cancel/Close Button
```tsx
<Button
  type="button"
  variant="ghost"    // ✅ ALWAYS use ghost for cancel
  onClick={handleClose}
>
  Hủy
</Button>
```

#### 2. Save/Create Button
```tsx
<Button
  type="submit"
  variant="default"  // ✅ Primary blue
  disabled={isLoading}
>
  <Save className="mr-2 h-4 w-4" />
  Lưu
</Button>
```

#### 3. Delete/Destructive Button
```tsx
<Button
  type="button"
  variant="destructive"  // ✅ Red for dangerous actions
  onClick={handleDelete}
>
  <Trash2 className="mr-2 h-4 w-4" />
  Xóa
</Button>
```

#### 4. Alternative Action
```tsx
<Button
  type="button"
  variant="outline"  // ✅ White bg, red text
  onClick={handleAlternative}
>
  <Download className="mr-2 h-4 w-4" />
  Tải xuống
</Button>
```

---

## 📐 DIALOG LAYOUT

### Standard Dialog Structure

```tsx
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent>
    {/* Header */}
    <DialogHeader>
      <DialogTitle className="flex items-center space-x-2">
        <Icon className="h-5 w-5" />
        <span>Dialog Title</span>
      </DialogTitle>
      <DialogDescription>
        Brief description of what this dialog does.
      </DialogDescription>
    </DialogHeader>

    {/* Content */}
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 py-4">
        {/* Form fields here */}
        <div className="grid gap-2">
          <Label htmlFor="field">Field Label *</Label>
          <Input id="field" {...register("field")} />
          {errors.field && (
            <p className="text-sm text-destructive">
              {errors.field.message}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
          Hủy
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Đang xử lý..." : "Lưu"}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
```

---

## 🎨 FORM FIELD STYLING

### Standard Field Pattern

```tsx
<div className="grid gap-2">
  <Label htmlFor="fieldName">
    Field Label {required && "*"}
  </Label>
  <Input
    id="fieldName"
    {...register("fieldName")}
    placeholder="Placeholder text"
  />
  {errors.fieldName && (
    <p className="text-sm text-destructive">
      {errors.fieldName.message}
    </p>
  )}
</div>
```

### Field Spacing
```tsx
// Container for all fields
<div className="grid gap-4 py-4">

// Individual field
<div className="grid gap-2">
```

### Multi-Column Layout
```tsx
// Two columns on desktop
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <div className="grid gap-2">
    {/* Field 1 */}
  </div>
  <div className="grid gap-2">
    {/* Field 2 */}
  </div>
</div>
```

---

## ⚡ LOADING STATES

### Button Loading State
```tsx
<Button type="submit" disabled={isLoading}>
  {isLoading ? (
    <>
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      Đang xử lý...
    </>
  ) : (
    <>
      <Save className="mr-2 h-4 w-4" />
      Lưu
    </>
  )}
</Button>
```

### Form Loading Overlay
```tsx
{isLoading && (
  <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin" />
  </div>
)}
```

---

## ✅ VALIDATION & ERROR DISPLAY

### Field Error
```tsx
{errors.fieldName && (
  <p className="text-sm text-destructive">
    {errors.fieldName.message}
  </p>
)}
```

### Warning Message
```tsx
{warning && (
  <p className="text-sm text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
    ⚠️ {warning}
  </p>
)}
```

### Success Message
```tsx
{success && (
  <p className="text-sm text-green-600 bg-green-50 p-2 rounded border border-green-200">
    ✅ {success}
  </p>
)}
```

---

## 🎯 EXAMPLES

### Example 1: Add/Create Dialog
```tsx
export function AddItemDialog({ open, onOpenChange, onSuccess }) {
  const [isLoading, setIsLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      await api.create(data);
      toast({ title: "Thành công", description: "Đã tạo mục mới" });
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Lỗi", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Plus className="h-5 w-5" />
            <span>Thêm mục mới</span>
          </DialogTitle>
          <DialogDescription>
            Nhập thông tin để tạo mục mới
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Tên *</Label>
              <Input id="name" {...register("name")} />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang tạo...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Tạo mới
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

### Example 2: Delete Confirmation Dialog
```tsx
export function DeleteConfirmDialog({ open, onOpenChange, item, onConfirm }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span>Xác nhận xóa</span>
          </DialogTitle>
          <DialogDescription>
            Bạn có chắc chắn muốn xóa "{item?.name}"? Hành động này không thể hoàn tác.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang xóa...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                Xóa
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 📋 CHECKLIST

Before committing a dialog component:
- [ ] Dialog uses default size or appropriate max-w-* class
- [ ] Cancel button uses `variant="ghost"`
- [ ] Primary action button has proper variant
- [ ] Buttons show loading state with spinner
- [ ] Form fields have proper labels and validation
- [ ] Error messages display correctly
- [ ] Dialog is responsive on mobile
- [ ] Keyboard navigation works (Tab, Enter, Esc)
- [ ] Focus management is correct

---

## 🚨 COMMON MISTAKES

### Mistake 1: Wrong Cancel Button Variant
```tsx
// ❌ WRONG
<Button variant="outline" onClick={handleClose}>
  Hủy
</Button>

// ✅ CORRECT
<Button variant="ghost" onClick={handleClose}>
  Hủy
</Button>
```

### Mistake 2: Custom Dialog Size Without Reason
```tsx
// ❌ WRONG - unnecessary custom size
<DialogContent className="sm:max-w-[500px]">

// ✅ CORRECT - use default
<DialogContent>
```

### Mistake 3: Missing Loading State
```tsx
// ❌ WRONG - no loading indication
<Button type="submit">
  Lưu
</Button>

// ✅ CORRECT - shows loading
<Button type="submit" disabled={isLoading}>
  {isLoading ? <Loader2 className="animate-spin" /> : "Lưu"}
</Button>
```

---

## 📚 RELATED DOCS

- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) - Overall design system
- [DESIGN_SYSTEM_README.md](./DESIGN_SYSTEM_README.md) - Quick start guide
- [UI_MIGRATION_GUIDE.md](./UI_MIGRATION_GUIDE.md) - Migration guide

---

**Last Updated:** 2025-10-01
**Version:** 1.0.0
**Status:** ✅ Active & Enforced
