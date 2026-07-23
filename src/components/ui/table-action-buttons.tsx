/**
 * 📋 Table Action Buttons
 *
 * Reusable action buttons for table operations
 * - Export buttons (CSV, Excel, JSON)
 * - Import button
 * - Reset columns button
 */

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Download,
  Upload,
  RotateCcw,
  FileText,
  FileSpreadsheet,
  FileJson,
} from "lucide-react";
import { ImportDialog } from "@/components/ui/import-dialog";
import { ImportOptions } from "@/utils/tableImport";

interface TableActionButtonsProps {
  // Export props
  onExportCSV?: () => void;
  onExportExcel?: () => void;
  onExportJSON?: () => void;

  // Import props
  onImport?: (data: any[]) => Promise<void>;
  importOptions?: ImportOptions;

  // Reset columns
  onResetColumns?: () => void;

  // Visibility toggles
  showExport?: boolean;
  showImport?: boolean;
  showResetColumns?: boolean;
}

export const TableActionButtons: React.FC<TableActionButtonsProps> = ({
  onExportCSV,
  onExportExcel,
  onExportJSON,
  onImport,
  importOptions,
  onResetColumns,
  showExport = true,
  showImport = true,
  showResetColumns = true,
}) => {
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  const hasExport = onExportCSV || onExportExcel || onExportJSON;

  return (
    <>
      <div className="flex gap-2">
        {/* Export Dropdown */}
        {showExport && hasExport && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onExportCSV && (
                <DropdownMenuItem onClick={onExportCSV}>
                  <FileText className="h-4 w-4 mr-2" />
                  Export CSV
                </DropdownMenuItem>
              )}
              {onExportExcel && (
                <DropdownMenuItem onClick={onExportExcel}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Export Excel
                </DropdownMenuItem>
              )}
              {onExportJSON && (
                <DropdownMenuItem onClick={onExportJSON}>
                  <FileJson className="h-4 w-4 mr-2" />
                  Export JSON
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Import Button */}
        {showImport && onImport && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setImportDialogOpen(true)}
          >
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
        )}

        {/* Reset Columns Button */}
        {showResetColumns && onResetColumns && (
          <Button
            variant="outline"
            size="sm"
            onClick={onResetColumns}
            title="Reset độ rộng cột về mặc định"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset Cột
          </Button>
        )}
      </div>

      {/* Import Dialog */}
      {onImport && (
        <ImportDialog
          open={importDialogOpen}
          onOpenChange={setImportDialogOpen}
          onImport={onImport}
          importOptions={importOptions}
        />
      )}
    </>
  );
};
