/**
 * Export Button Component
 * Generic export component for any table
 */

import { useState } from "react";
import { Download, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ExportConfig } from "./types";
import { exportToCSV, generateCSVTemplate } from "./csvUtils";
import { ImportConfig } from "./types";

interface ExportButtonProps {
  exportConfig: ExportConfig;
  importConfig?: ImportConfig; // For template export
  disabled?: boolean;
  className?: string;
}

export function ExportButton({
  exportConfig,
  importConfig,
  disabled,
  className,
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleExportData = async () => {
    setIsExporting(true);

    try {
      // Fetch data from database
      let query = supabase
        .from(exportConfig.tableName)
        .select(exportConfig.columns.join(","));

      // Apply filters if provided
      if (exportConfig.filters) {
        Object.entries(exportConfig.filters).forEach(([key, value]) => {
          if (value !== null && value !== undefined) {
            query = query.eq(key, value);
          }
        });
      }

      const { data, error } = await query;

      if (error) throw error;

      if (!data || data.length === 0) {
        toast({
          variant: "destructive",
          title: "No data to export",
          description: "No records found matching the criteria",
        });
        return;
      }

      // Convert to CSV
      const columns = exportConfig.columns.map((field) => ({
        header: field
          .replace(/_/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase()),
        field,
      }));

      exportToCSV(data, columns, exportConfig.filename);

      toast({
        title: "Export successful",
        description: `Exported ${data.length} records to ${exportConfig.filename}`,
      });
    } catch (error: any) {
      console.error("Export error:", error);
      toast({
        variant: "destructive",
        title: "Export failed",
        description: error.message,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportTemplate = () => {
    if (!importConfig) {
      toast({
        variant: "destructive",
        title: "Template not available",
        description: "Import configuration not provided",
      });
      return;
    }

    try {
      const csvContent = generateCSVTemplate(
        importConfig.columns,
        importConfig.exampleData,
      );

      const filename = `${importConfig.templateName}_template.csv`;
      const blob = new Blob(["\ufeff" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);

      link.setAttribute("href", url);
      link.setAttribute("download", filename);
      link.style.visibility = "hidden";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Template downloaded",
        description: `Template file: ${filename}`,
      });
    } catch (error: any) {
      console.error("Template export error:", error);
      toast({
        variant: "destructive",
        title: "Template export failed",
        description: error.message,
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button disabled={disabled || isExporting} variant="outline" className={className}>
          <Download className="w-3.5 h-3.5" />
          {isExporting ? "Exporting..." : "Export"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleExportData}>
          <FileDown className="mr-2 h-4 w-4" />
          Export Current Data
        </DropdownMenuItem>

        {importConfig && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleExportTemplate}>
              <FileDown className="mr-2 h-4 w-4" />
              Download Import Template
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
