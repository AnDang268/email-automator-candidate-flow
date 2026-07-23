/**
 * 📤 useTableExport Hook
 *
 * Custom hook for easy table export integration
 */

import { useCallback } from "react";
import {
  exportToCSV,
  exportToExcel,
  exportToJSON,
  ExportColumn,
  ExportOptions,
} from "@/utils/tableExport";
import { useToast } from "@/hooks/use-toast";

export interface UseTableExportOptions {
  filename?: string;
  columns?: ExportColumn[];
  excludeColumns?: string[];
}

export const useTableExport = (options: UseTableExportOptions = {}) => {
  const { toast } = useToast();

  const exportCSV = useCallback(
    (data: any[], customOptions?: ExportOptions) => {
      try {
        if (!data || data.length === 0) {
          toast({
            title: "Không có dữ liệu",
            description: "Không có dữ liệu để export",
            variant: "destructive",
          });
          return;
        }

        exportToCSV(data, { ...options, ...customOptions });

        toast({
          title: "Export thành công",
          description: `Đã export ${data.length} dòng dữ liệu sang CSV`,
        });
      } catch (error) {
        console.error("Export CSV error:", error);
        toast({
          title: "Lỗi export",
          description: "Không thể export dữ liệu",
          variant: "destructive",
        });
      }
    },
    [options, toast],
  );

  const exportExcel = useCallback(
    (data: any[], customOptions?: ExportOptions) => {
      try {
        if (!data || data.length === 0) {
          toast({
            title: "Không có dữ liệu",
            description: "Không có dữ liệu để export",
            variant: "destructive",
          });
          return;
        }

        exportToExcel(data, { ...options, ...customOptions });

        toast({
          title: "Export thành công",
          description: `Đã export ${data.length} dòng dữ liệu sang Excel`,
        });
      } catch (error) {
        console.error("Export Excel error:", error);
        toast({
          title: "Lỗi export",
          description: "Không thể export dữ liệu",
          variant: "destructive",
        });
      }
    },
    [options, toast],
  );

  const exportJSON = useCallback(
    (data: any[], customOptions?: ExportOptions) => {
      try {
        if (!data || data.length === 0) {
          toast({
            title: "Không có dữ liệu",
            description: "Không có dữ liệu để export",
            variant: "destructive",
          });
          return;
        }

        exportToJSON(data, { ...options, ...customOptions });

        toast({
          title: "Export thành công",
          description: `Đã export ${data.length} dòng dữ liệu sang JSON`,
        });
      } catch (error) {
        console.error("Export JSON error:", error);
        toast({
          title: "Lỗi export",
          description: "Không thể export dữ liệu",
          variant: "destructive",
        });
      }
    },
    [options, toast],
  );

  return {
    exportCSV,
    exportExcel,
    exportJSON,
  };
};
