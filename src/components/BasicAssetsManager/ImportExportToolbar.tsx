/**
 * Import/Export Toolbar for Basic Assets
 * Unified import for ALL asset types
 *
 * TEMPORARILY DISABLED: Causing bundling errors
 */

// TEMPORARILY DISABLED: Causing bundling errors
// import { ImportButton, ExportButton } from '@/components/ImportExport'
// import { basicAssetsImportConfig } from '@/config/unifiedImportConfigs'

interface ImportExportToolbarProps {
  categoryFilter: string;
  onImportComplete?: () => void;
}

export function ImportExportToolbar({
  categoryFilter,
  onImportComplete,
}: ImportExportToolbarProps) {
  // TEMPORARILY DISABLED: Causing bundling errors
  // Return empty div for now
  return (
    <div className="flex gap-2">
      {/* TEMPORARILY DISABLED: Import/Export buttons causing bundling errors */}
      {/* <ImportButton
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
      /> */}
    </div>
  );
}
