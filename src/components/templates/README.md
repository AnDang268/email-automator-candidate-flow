# UI Templates

Reusable layout templates following Vercel UI Design Standards v2.1

## Available Templates

### 1. ListViewTemplate

Generic list view with filters, search, and bulk operations.

**Features:**

- ✅ Filter buttons with counts
- ✅ Search functionality
- ✅ Bulk selection with checkboxes
- ✅ Bulk actions (delete, toggle, export, etc.)
- ✅ Empty states
- ✅ Loading states
- ✅ Protected items (disabled checkboxes)
- ✅ Responsive design (mobile-first)
- ✅ Touch-compliant buttons (44px mobile, 40px desktop)

**Usage:**

```tsx
import { ListViewTemplate } from "@/components/templates/ListViewTemplate";

function MyListPage() {
  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [filter, setFilter] = useState("all");

  return (
    <ListViewTemplate
      title="Manage Items"
      description="List of all items with bulk operations"
      items={items}
      getItemId={(item) => item.id}
      isItemProtected={(item) => item.isActive}
      renderItem={(item) => (
        <Card>
          <CardContent className="p-4">
            <h4>{item.name}</h4>
            <p>{item.description}</p>
          </CardContent>
        </Card>
      )}
      // Bulk operations
      enableBulkSelect
      selectedIds={selectedIds}
      onSelectionChange={setSelectedIds}
      bulkActions={[
        {
          label: "Xóa {count} mục",
          icon: Trash2,
          variant: "destructive",
          onClick: handleBulkDelete,
          confirmMessage: "Bạn có chắc chắn muốn xóa {count} item(s)?",
        },
        {
          label: "Bật {count} mục",
          icon: CheckCircle,
          variant: "outline",
          onClick: (ids) => handleBulkToggle(ids, true),
        },
      ]}
      // Filters
      filters={[
        { value: "all", label: "All", count: items.length },
        { value: "active", label: "Active", count: activeCount },
        { value: "inactive", label: "Inactive", count: inactiveCount },
      ]}
      activeFilter={filter}
      onFilterChange={setFilter}
      // Actions
      onAdd={handleAddNew}
      onRefresh={loadItems}
      onSearch={handleSearch}
    />
  );
}
```

## Creating New Templates

When creating a new template:

1. **Follow Vercel Design Standards** - See `docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md`
2. **Make it Generic** - Use TypeScript generics for type safety
3. **Provide Render Props** - Allow customization via render functions
4. **Include Examples** - Add usage examples in JSDoc comments
5. **Touch Targets** - 44px mobile, 40px desktop
6. **Responsive** - Mobile-first approach
7. **Accessibility** - ARIA labels, keyboard navigation

## Template Checklist

- [ ] TypeScript with proper types
- [ ] Generic type support (`<T>`)
- [ ] Render prop pattern
- [ ] Touch-compliant buttons
- [ ] Responsive layout
- [ ] Loading states
- [ ] Empty states
- [ ] Error handling
- [ ] JSDoc documentation
- [ ] Usage examples

## Design Principles

1. **Composition over Configuration** - Prefer render props over config objects
2. **Sensible Defaults** - Work out of the box with minimal props
3. **Escape Hatches** - Allow full customization when needed
4. **Type Safety** - Full TypeScript support
5. **Performance** - Memoization where needed
6. **Accessibility** - WCAG 2.1 AA compliant

## Related Documentation

- [UI Design System](../../docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md)
- [Vercel Design Guidelines](https://vercel.com/design/guidelines)
- [Component Patterns](../../docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md#component-patterns)

## Version

**Template Library Version:** 1.0.0
**Last Updated:** 2025-10-26
**Compatible with:** UI Design System v2.1+
