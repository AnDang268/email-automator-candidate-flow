/**
 * Import/Export Toolbar for Basic Assets
 * Unified import for ALL asset types
 */

import { ImportButton, ExportButton } from '@/components/ImportExport'
import { basicAssetsImportConfig } from '@/config/unifiedImportConfigs'

interface ImportExportToolbarProps {
  categoryFilter: string
  onImportComplete?: () => void
}

export function ImportExportToolbar({ categoryFilter, onImportComplete }: ImportExportToolbarProps) {
  // Use unified config for all asset types
  const config = basicAssetsImportConfig

  // Export config based on category
  const exportConfig = {
    tableName: 'basic_assets',
    columns: [
      'asset_code',
      'asset_name',
      'category',
      'department',
      'assigned_to',
      'manufacturer',
      'model',
      'serial_number',
      'cpu',
      'ram',
      'storage',
      'status',
      'condition',
      'purchase_date',
      'purchase_price',
      'supplier',
      'warranty_end_date',
      'notes'
    ],
    filename: `assets_${categoryFilter !== 'all' ? categoryFilter.toLowerCase() : 'all'}_export_${new Date().toISOString().split('T')[0]}.csv`,
    filters: categoryFilter !== 'all' ? { category: categoryFilter } : undefined
  }

  return (
    <div className="flex gap-2">
      <ImportButton
        config={config}
        onImportComplete={(result) => {
          if (result.success && onImportComplete) {
            onImportComplete()
          }
        }}
      />
      <ExportButton
        exportConfig={exportConfig}
        importConfig={config}
      />
    </div>
  )
}
