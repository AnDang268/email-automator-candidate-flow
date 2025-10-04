/**
 * Import/Export Toolbar for Basic Assets
 * Adds Import/Export buttons based on current category filter
 */

import { ImportButton, ExportButton } from '@/components/ImportExport'
import {
  laptopImportConfig,
  mobileImportConfig,
  printerImportConfig
} from '@/config/importConfigs'

interface ImportExportToolbarProps {
  categoryFilter: string
  onImportComplete?: () => void
}

export function ImportExportToolbar({ categoryFilter, onImportComplete }: ImportExportToolbarProps) {
  // Determine which config to use based on category filter
  const getConfig = () => {
    switch (categoryFilter) {
      case 'COMPUTER':
        return laptopImportConfig
      case 'MOBILE':
        return mobileImportConfig
      case 'PRINTER':
        return printerImportConfig
      default:
        // If "all" or other category, use laptop as default
        return laptopImportConfig
    }
  }

  const config = getConfig()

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
