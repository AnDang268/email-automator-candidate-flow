/**
 * 📊 Table Export Utilities
 *
 * Utilities for exporting table data to various formats
 * - CSV export
 * - Excel export (XLSX)
 * - JSON export
 */

import * as XLSX from "xlsx";

export interface ExportColumn {
  key: string;
  label: string;
  format?: (value: any) => string;
}

export interface ExportOptions {
  filename?: string;
  columns?: ExportColumn[];
  excludeColumns?: string[];
}

/**
 * Export data to CSV format
 */
export const exportToCSV = (data: any[], options: ExportOptions = {}): void => {
  const { filename = "export.csv", columns, excludeColumns = [] } = options;

  if (!data || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  // Determine columns to export
  let exportColumns: ExportColumn[];
  if (columns) {
    exportColumns = columns;
  } else {
    // Auto-detect columns from first row
    const firstRow = data[0];
    exportColumns = Object.keys(firstRow)
      .filter((key) => !excludeColumns.includes(key))
      .map((key) => ({
        key,
        label: key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      }));
  }

  // Create CSV header
  const headers = exportColumns.map((col) => col.label);
  const csvRows = [headers.join(",")];

  // Create CSV rows
  data.forEach((row) => {
    const values = exportColumns.map((col) => {
      const value = row[col.key];
      const formattedValue = col.format ? col.format(value) : value;

      // Escape commas and quotes
      const stringValue = String(formattedValue ?? "");
      if (
        stringValue.includes(",") ||
        stringValue.includes('"') ||
        stringValue.includes("\n")
      ) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    });
    csvRows.push(values.join(","));
  });

  // Create blob and download
  const csvContent = csvRows.join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  downloadBlob(blob, filename.endsWith(".csv") ? filename : `${filename}.csv`);
};

/**
 * Export data to Excel format (XLSX)
 */
export const exportToExcel = (
  data: any[],
  options: ExportOptions = {},
): void => {
  const { filename = "export.xlsx", columns, excludeColumns = [] } = options;

  if (!data || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  // Determine columns to export
  let exportColumns: ExportColumn[];
  if (columns) {
    exportColumns = columns;
  } else {
    // Auto-detect columns from first row
    const firstRow = data[0];
    exportColumns = Object.keys(firstRow)
      .filter((key) => !excludeColumns.includes(key))
      .map((key) => ({
        key,
        label: key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      }));
  }

  // Prepare data for Excel
  const excelData = data.map((row) => {
    const excelRow: any = {};
    exportColumns.forEach((col) => {
      const value = row[col.key];
      excelRow[col.label] = col.format ? col.format(value) : value;
    });
    return excelRow;
  });

  // Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(excelData);

  // Auto-size columns
  const columnWidths = exportColumns.map((col) => ({
    wch: Math.max(col.label.length, 15),
  }));
  worksheet["!cols"] = columnWidths;

  // Create workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Data");

  // Download
  XLSX.writeFile(
    workbook,
    filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`,
  );
};

/**
 * Export data to JSON format
 */
export const exportToJSON = (
  data: any[],
  options: ExportOptions = {},
): void => {
  const { filename = "export.json", columns, excludeColumns = [] } = options;

  if (!data || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  // Filter data if columns specified
  let exportData = data;
  if (columns || excludeColumns.length > 0) {
    exportData = data.map((row) => {
      const filteredRow: any = {};
      if (columns) {
        columns.forEach((col) => {
          filteredRow[col.key] = row[col.key];
        });
      } else {
        Object.keys(row).forEach((key) => {
          if (!excludeColumns.includes(key)) {
            filteredRow[key] = row[key];
          }
        });
      }
      return filteredRow;
    });
  }

  // Create JSON blob and download
  const jsonContent = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonContent], {
    type: "application/json;charset=utf-8;",
  });
  downloadBlob(
    blob,
    filename.endsWith(".json") ? filename : `${filename}.json`,
  );
};

/**
 * Helper to download blob as file
 */
const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Format helpers for common data types
 */
export const formatters = {
  date: (value: any): string => {
    if (!value) return "";
    const date = new Date(value);
    return date.toLocaleDateString("vi-VN");
  },

  datetime: (value: any): string => {
    if (!value) return "";
    const date = new Date(value);
    return date.toLocaleString("vi-VN");
  },

  currency: (value: any): string => {
    if (value === null || value === undefined) return "";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(value);
  },

  number: (value: any): string => {
    if (value === null || value === undefined) return "";
    return new Intl.NumberFormat("vi-VN").format(value);
  },

  boolean: (value: any): string => {
    return value ? "Có" : "Không";
  },

  status: (value: any): string => {
    return value ? String(value) : "";
  },
};
