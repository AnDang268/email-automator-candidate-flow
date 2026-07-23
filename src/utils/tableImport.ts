/**
 * 📥 Table Import Utilities
 *
 * Utilities for importing table data from various formats
 * - CSV import
 * - Excel import (XLSX, XLS)
 * - JSON import
 */

import * as XLSX from "xlsx";

export interface ImportColumn {
  key: string;
  label: string;
  required?: boolean;
  validate?: (value: any) => boolean | string;
  transform?: (value: any) => any;
}

export interface ImportOptions {
  columns?: ImportColumn[];
  skipHeader?: boolean;
  maxRows?: number;
}

export interface ImportResult {
  success: boolean;
  data: any[];
  errors: ImportError[];
  warnings: string[];
}

export interface ImportError {
  row: number;
  column: string;
  message: string;
}

/**
 * Import data from CSV file
 */
export const importFromCSV = async (
  file: File,
  options: ImportOptions = {},
): Promise<ImportResult> => {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const result = parseCSV(text, options);
        resolve(result);
      } catch (error) {
        resolve({
          success: false,
          data: [],
          errors: [
            {
              row: 0,
              column: "",
              message: `Failed to parse CSV: ${error instanceof Error ? error.message : "Unknown error"}`,
            },
          ],
          warnings: [],
        });
      }
    };

    reader.onerror = () => {
      resolve({
        success: false,
        data: [],
        errors: [
          {
            row: 0,
            column: "",
            message: "Failed to read file",
          },
        ],
        warnings: [],
      });
    };

    reader.readAsText(file);
  });
};

/**
 * Import data from Excel file
 */
export const importFromExcel = async (
  file: File,
  options: ImportOptions = {},
): Promise<ImportResult> => {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: "array" });

        // Get first sheet
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const result = parseExcelData(jsonData as any[][], options);
        resolve(result);
      } catch (error) {
        resolve({
          success: false,
          data: [],
          errors: [
            {
              row: 0,
              column: "",
              message: `Failed to parse Excel: ${error instanceof Error ? error.message : "Unknown error"}`,
            },
          ],
          warnings: [],
        });
      }
    };

    reader.onerror = () => {
      resolve({
        success: false,
        data: [],
        errors: [
          {
            row: 0,
            column: "",
            message: "Failed to read file",
          },
        ],
        warnings: [],
      });
    };

    reader.readAsArrayBuffer(file);
  });
};

/**
 * Import data from JSON file
 */
export const importFromJSON = async (
  file: File,
  options: ImportOptions = {},
): Promise<ImportResult> => {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const jsonData = JSON.parse(text);

        if (!Array.isArray(jsonData)) {
          throw new Error("JSON must contain an array of objects");
        }

        const result = validateAndTransformData(jsonData, options);
        resolve(result);
      } catch (error) {
        resolve({
          success: false,
          data: [],
          errors: [
            {
              row: 0,
              column: "",
              message: `Failed to parse JSON: ${error instanceof Error ? error.message : "Unknown error"}`,
            },
          ],
          warnings: [],
        });
      }
    };

    reader.onerror = () => {
      resolve({
        success: false,
        data: [],
        errors: [
          {
            row: 0,
            column: "",
            message: "Failed to read file",
          },
        ],
        warnings: [],
      });
    };

    reader.readAsText(file);
  });
};

/**
 * Parse CSV text content
 */
const parseCSV = (text: string, options: ImportOptions): ImportResult => {
  const lines = text.split("\n").filter((line) => line.trim());

  if (lines.length === 0) {
    return {
      success: false,
      data: [],
      errors: [{ row: 0, column: "", message: "Empty file" }],
      warnings: [],
    };
  }

  // Parse header
  const headerLine = lines[0];
  const headers = parseCSVLine(headerLine);

  // Parse data rows
  const dataRows: any[] = [];
  const startRow = options.skipHeader ? 1 : 0;
  const maxRows = options.maxRows || lines.length;

  for (let i = startRow + 1; i < Math.min(lines.length, maxRows + 1); i++) {
    const values = parseCSVLine(lines[i]);
    const row: any = {};

    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });

    dataRows.push(row);
  }

  return validateAndTransformData(dataRows, options);
};

/**
 * Parse a single CSV line
 */
const parseCSVLine = (line: string): string[] => {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
};

/**
 * Parse Excel data array
 */
const parseExcelData = (
  data: any[][],
  options: ImportOptions,
): ImportResult => {
  if (data.length === 0) {
    return {
      success: false,
      data: [],
      errors: [{ row: 0, column: "", message: "Empty file" }],
      warnings: [],
    };
  }

  // First row is headers
  const headers = data[0].map((h) => String(h).trim());

  // Convert rows to objects
  const dataRows: any[] = [];
  const startRow = options.skipHeader ? 1 : 0;
  const maxRows = options.maxRows || data.length;

  for (let i = startRow + 1; i < Math.min(data.length, maxRows + 1); i++) {
    const row: any = {};
    const values = data[i];

    headers.forEach((header, index) => {
      row[header] = values[index] !== undefined ? values[index] : "";
    });

    dataRows.push(row);
  }

  return validateAndTransformData(dataRows, options);
};

/**
 * Validate and transform imported data
 */
const validateAndTransformData = (
  data: any[],
  options: ImportOptions,
): ImportResult => {
  const errors: ImportError[] = [];
  const warnings: string[] = [];
  const transformedData: any[] = [];

  data.forEach((row, rowIndex) => {
    const transformedRow: any = {};
    let rowHasErrors = false;

    if (options.columns) {
      options.columns.forEach((col) => {
        const value =
          row[col.label] !== undefined ? row[col.label] : row[col.key];

        // Check required
        if (
          col.required &&
          (value === undefined || value === null || value === "")
        ) {
          errors.push({
            row: rowIndex + 1,
            column: col.label,
            message: "Required field is missing",
          });
          rowHasErrors = true;
          return;
        }

        // Validate
        if (
          col.validate &&
          value !== undefined &&
          value !== null &&
          value !== ""
        ) {
          const validationResult = col.validate(value);
          if (validationResult !== true) {
            errors.push({
              row: rowIndex + 1,
              column: col.label,
              message:
                typeof validationResult === "string"
                  ? validationResult
                  : "Invalid value",
            });
            rowHasErrors = true;
            return;
          }
        }

        // Transform
        transformedRow[col.key] = col.transform ? col.transform(value) : value;
      });
    } else {
      // No column spec, use all fields as-is
      Object.assign(transformedRow, row);
    }

    if (!rowHasErrors) {
      transformedData.push(transformedRow);
    }
  });

  return {
    success: errors.length === 0,
    data: transformedData,
    errors,
    warnings,
  };
};

/**
 * Common validators
 */
export const validators = {
  required: (value: any): boolean | string => {
    return (
      (value !== undefined && value !== null && value !== "") ||
      "This field is required"
    );
  },

  email: (value: any): boolean | string => {
    if (!value) return true; // Allow empty if not required
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(String(value)) || "Invalid email format";
  },

  number: (value: any): boolean | string => {
    if (!value) return true;
    return !isNaN(Number(value)) || "Must be a number";
  },

  positiveNumber: (value: any): boolean | string => {
    if (!value) return true;
    const num = Number(value);
    return (!isNaN(num) && num > 0) || "Must be a positive number";
  },

  date: (value: any): boolean | string => {
    if (!value) return true;
    const date = new Date(value);
    return !isNaN(date.getTime()) || "Invalid date format";
  },

  url: (value: any): boolean | string => {
    if (!value) return true;
    try {
      new URL(String(value));
      return true;
    } catch {
      return "Invalid URL format";
    }
  },
};

/**
 * Common transformers
 */
export const transformers = {
  trim: (value: any): any => {
    return typeof value === "string" ? value.trim() : value;
  },

  toLowerCase: (value: any): any => {
    return typeof value === "string" ? value.toLowerCase() : value;
  },

  toUpperCase: (value: any): any => {
    return typeof value === "string" ? value.toUpperCase() : value;
  },

  toNumber: (value: any): number | null => {
    if (value === null || value === undefined || value === "") return null;
    const num = Number(value);
    return isNaN(num) ? null : num;
  },

  toBoolean: (value: any): boolean => {
    if (typeof value === "boolean") return value;
    const str = String(value).toLowerCase().trim();
    return ["true", "1", "yes", "có"].includes(str);
  },

  toDate: (value: any): string | null => {
    if (!value) return null;
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date.toISOString();
  },
};
