# UI Design System

**Component Library & Design Tokens**

## Design Tokens

### Colors
```css
--primary: 222.2 47.4% 11.2%;
--secondary: 210 40% 96.1%;
--accent: 210 40% 96.1%;
--destructive: 0 84.2% 60.2%;
```

### Typography
- Font: Inter, system-ui
- Sizes: text-xs, text-sm, text-base, text-lg, text-xl, text-2xl

## Component Library

### Shadcn/ui Components
- Button, Card, Dialog, Table, Form, Input, Select
- Dropdown, Tabs, Toast, Alert, Badge

### Custom Components
- **PageHeader** - Consistent page headers with breadcrumbs
- **StatsCard** - Dashboard statistics cards
- **DataTable** - Enhanced table with sorting, filtering
- **ImportButton** - CSV import dialog
- **ExportButton** - Export dropdown

## Layout Standards

### Responsive Grid
```typescript
<ResponsiveGrid cols={{ base: 1, sm: 2, lg: 4 }}>
  <StatsCard />
</ResponsiveGrid>
```

### Dialog Standards
- Max width: 600px
- Consistent header, content, footer
- Close button top-right
- Action buttons bottom-right

## Related Docs
- Component code: `src/components/ui/`
- Design system: `docs/DESIGN_SYSTEM.md`
