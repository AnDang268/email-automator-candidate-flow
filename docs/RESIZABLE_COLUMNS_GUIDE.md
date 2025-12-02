# 📏 Resizable Columns & Export/Import Implementation Guide

Hướng dẫn triển khai resizable columns và export/import cho các table components.

## ✅ Đã Triển Khai

- ✅ **BasicAssetsManager** - Reference implementation (already done)
- ✅ **ScheduledEmailManagement** - Complete with export (no import)

## 🎯 Pattern Triển Khai

### Step 1: Import Dependencies

```typescript
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";
```

### Step 2: Define Column Configuration

```typescript
// Outside component or at the top
const tableColumns = [
  { key: 'column1', minWidth: 120, defaultWidth: 150 },
  { key: 'column2', minWidth: 150, defaultWidth: 200 },
  { key: 'column3', minWidth: 100, defaultWidth: 130 },
  // ... more columns
];
```

### Step 3: Initialize Hooks

```typescript
export function YourComponent() {
  // ... existing state ...

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } = useResizableColumns({
    columns: tableColumns,
    storageKey: 'your-component-column-widths' // unique key
  });

  // Export functionality
  const { exportCSV, exportExcel, exportJSON } = useTableExport({
    filename: 'your-data',
    columns: [
      { key: 'field1', label: 'Label 1' },
      { key: 'field2', label: 'Label 2', format: formatters.date },
      { key: 'field3', label: 'Label 3', format: formatters.currency },
      // ... more columns
    ]
  });

  // ... rest of component ...
}
```

### Step 4: Add Action Buttons

```tsx
<div className="flex gap-2">
  <Button onClick={refreshData} variant="outline">
    <RefreshCw className="h-4 w-4 mr-2" />
    Làm mới
  </Button>
  <TableActionButtons
    onExportCSV={() => exportCSV(data)}
    onExportExcel={() => exportExcel(data)}
    onExportJSON={() => exportJSON(data)}
    onResetColumns={resetColumnWidths}
    showImport={false} // set to true if you want import
    // If import needed:
    // onImport={handleImport}
    // importOptions={{ columns: [...] }}
  />
</div>
```

### Step 5: Update Table Headers

Replace `<TableHead>` with `<ResizableTableHead>`:

```tsx
<TableHeader>
  <TableRow>
    <ResizableTableHead
      columnKey="column1"
      width={columnWidths.column1}
      minWidth={120}
      onResizeStart={handleResizeStart}
      isResizing={resizingColumn === 'column1'}
    >
      Column 1 Label
    </ResizableTableHead>
    <ResizableTableHead
      columnKey="column2"
      width={columnWidths.column2}
      minWidth={150}
      onResizeStart={handleResizeStart}
      isResizing={resizingColumn === 'column2'}
    >
      Column 2 Label
    </ResizableTableHead>
    {/* ... more columns ... */}
  </TableRow>
</TableHeader>
```

## 📊 Export Column Formatters

Available formatters in `formatters` object:

- `formatters.date` - Format date to vi-VN locale
- `formatters.datetime` - Format datetime to vi-VN locale
- `formatters.currency` - Format as VND currency
- `formatters.number` - Format number with thousands separator
- `formatters.boolean` - Convert to "Có"/"Không"
- `formatters.status` - Keep as string

## 📥 Import Configuration (Optional)

If component needs import functionality:

```typescript
import { ImportColumn, validators, transformers } from "@/utils/tableImport";

const importColumns: ImportColumn[] = [
  {
    key: 'field1',
    label: 'Label 1',
    required: true,
    validate: validators.required
  },
  {
    key: 'field2',
    label: 'Label 2',
    validate: validators.email,
    transform: transformers.toLowerCase
  },
  // ... more columns
];

const handleImport = async (data: any[]) => {
  // Process imported data
  for (const row of data) {
    // Save to database
  }
  // Refresh data
  await loadData();
};

// In TableActionButtons:
<TableActionButtons
  onImport={handleImport}
  importOptions={{ columns: importColumns }}
  showImport={true}
/>
```

## 🎨 Available Validators

- `validators.required` - Field must have value
- `validators.email` - Valid email format
- `validators.number` - Must be number
- `validators.positiveNumber` - Must be positive number
- `validators.date` - Valid date
- `validators.url` - Valid URL

## 🔄 Available Transformers

- `transformers.trim` - Trim whitespace
- `transformers.toLowerCase` - Convert to lowercase
- `transformers.toUpperCase` - Convert to uppercase
- `transformers.toNumber` - Convert to number
- `transformers.toBoolean` - Convert to boolean
- `transformers.toDate` - Convert to ISO date string

## 📝 Components To Implement

### Priority 1 (Large tables with frequent use):
- [ ] **CandidatesManager** - Candidate management
- [ ] **UserManagement** - User management page
- [ ] **NetworkDevicesManager** - Network devices
- [ ] **PositionsManagement** - Job positions
- [ ] **ContractsManager** - Contract management

### Priority 2 (Medium importance):
- [ ] **EmailQueueMonitor** - Email queue monitoring
- [ ] **CandidateSourcesManager** - Candidate sources
- [ ] **AppConfigManager** - App configuration
- [ ] **EnhancedPermissionManagement** - Permissions
- [ ] **MasterDataManagement** - Master data

### Priority 3 (Lower priority):
- [ ] **PermissionManagement** (page)
- [ ] **EvaluationReport**
- [ ] **RoutingTemplateManagement**
- [ ] **VotingAdmin**

## 🔍 Testing Checklist

After implementing for each component:

- [ ] Columns can be resized by dragging
- [ ] Column widths persist after page reload
- [ ] Reset button restores default widths
- [ ] Export CSV works correctly
- [ ] Export Excel works correctly
- [ ] Export JSON works correctly
- [ ] Export includes all visible data
- [ ] Export respects column formatters
- [ ] (If import) Import dialog opens
- [ ] (If import) Import validates data
- [ ] (If import) Import shows preview
- [ ] (If import) Import saves to database

## 🚀 Quick Implementation Script

For quick implementation, follow this checklist:

1. Copy imports from Step 1
2. Copy column config from Step 2 (adjust for your columns)
3. Copy hooks initialization from Step 3 (adjust column definitions)
4. Add TableActionButtons to your toolbar
5. Replace all `<TableHead>` with `<ResizableTableHead>`
6. Test: resize, reset, export CSV/Excel/JSON
7. Commit with message: "feat: Add resizable columns and export to [ComponentName]"

## 📖 Examples

See these files for complete examples:
- `src/components/BasicAssetsManager.tsx` - Full implementation with bulk actions
- `src/components/ScheduledEmailManagement.tsx` - Clean implementation

## 🛠️ Utilities Location

- **Hooks**: `src/hooks/useResizableColumns.ts`, `src/hooks/useTableExport.ts`
- **Components**: `src/components/ui/resizable-table-head.tsx`, `src/components/ui/table-action-buttons.tsx`, `src/components/ui/import-dialog.tsx`
- **Utils**: `src/utils/tableExport.ts`, `src/utils/tableImport.ts`
