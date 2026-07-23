/**
 * CSV Import/Export Utilities
 */

import { parse } from "csv-parse/sync";
import { ImportColumnMapping, ImportError } from "./types";

/**
 * Parse CSV file to array of objects
 */
export async function parseCSVFile(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const records = parse(text, {
          columns: true,
          skip_empty_lines: true,
          bom: true,
          relax_quotes: true,
          relax_column_count: true,
          trim: true,
        });
        resolve(records);
      } catch (error) {
        reject(new Error(`CSV parsing error: ${error.message}`));
      }
    };

    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

/**
 * Validate and transform CSV data according to column mappings
 */
export function validateAndTransformData(
  records: any[],
  columns: ImportColumnMapping[],
): { data: any[]; errors: ImportError[] } {
  const transformedData: any[] = [];
  const errors: ImportError[] = [];

  records.forEach((record, index) => {
    const rowNumber = index + 2; // +2 because row 1 is header, index starts at 0
    const transformedRow: any = {};
    let hasError = false;

    columns.forEach((column) => {
      const csvValue = record[column.csvHeader];

      // Check required fields
      if (
        column.required &&
        (csvValue === undefined || csvValue === null || csvValue === "")
      ) {
        errors.push({
          row: rowNumber,
          field: column.csvHeader,
          message: `Required field "${column.csvHeader}" is missing`,
          value: csvValue,
        });
        hasError = true;
        return;
      }

      // Skip if empty and not required
      if (!csvValue && !column.required) {
        transformedRow[column.dbField] = null;
        return;
      }

      // Transform value
      let transformedValue = csvValue;

      // Type conversion
      switch (column.type) {
        case "number":
          transformedValue = csvValue
            ? Number(csvValue.toString().replace(/,/g, ""))
            : null;
          if (csvValue && isNaN(transformedValue)) {
            errors.push({
              row: rowNumber,
              field: column.csvHeader,
              message: `"${csvValue}" is not a valid number`,
              value: csvValue,
            });
            hasError = true;
          }
          break;

        case "date":
          if (csvValue) {
            // Support formats: YYYY-MM-DD, DD/MM/YYYY
            const dateValue = parseDateString(csvValue);
            if (!dateValue) {
              errors.push({
                row: rowNumber,
                field: column.csvHeader,
                message: `"${csvValue}" is not a valid date (use YYYY-MM-DD or DD/MM/YYYY)`,
                value: csvValue,
              });
              hasError = true;
            } else {
              transformedValue = dateValue;
            }
          }
          break;

        case "boolean":
          transformedValue = ["true", "yes", "1", "YES", "TRUE", "Y"].includes(
            csvValue?.toString().toLowerCase(),
          );
          break;

        case "enum":
          if (
            csvValue &&
            column.enumValues &&
            !column.enumValues.includes(csvValue)
          ) {
            errors.push({
              row: rowNumber,
              field: column.csvHeader,
              message: `"${csvValue}" is not a valid value. Allowed: ${column.enumValues.join(", ")}`,
              value: csvValue,
            });
            hasError = true;
          }
          break;
      }

      // Custom transform
      if (column.transform && transformedValue) {
        try {
          transformedValue = column.transform(transformedValue);
        } catch (error) {
          errors.push({
            row: rowNumber,
            field: column.csvHeader,
            message: `Transform error: ${error.message}`,
            value: csvValue,
          });
          hasError = true;
        }
      }

      // Custom validation
      if (column.validate && transformedValue) {
        const validationError = column.validate(transformedValue);
        if (validationError) {
          errors.push({
            row: rowNumber,
            field: column.csvHeader,
            message: validationError,
            value: csvValue,
          });
          hasError = true;
        }
      }

      transformedRow[column.dbField] = transformedValue;
    });

    if (!hasError) {
      transformedData.push(transformedRow);
    }
  });

  return { data: transformedData, errors };
}

/**
 * Parse date string to YYYY-MM-DD format
 */
function parseDateString(dateStr: string): string | null {
  if (!dateStr) return null;

  // Already in YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }

  // DD/MM/YYYY format
  const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  // Try parsing as Date
  try {
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split("T")[0];
    }
  } catch {
    // Ignore
  }

  return null;
}

/**
 * Generate CSV template content
 */
export function generateCSVTemplate(
  columns: ImportColumnMapping[],
  exampleData?: Record<string, any>,
): string {
  // Header row
  const headers = columns.map((col) => col.csvHeader);

  // Type hint row
  const typeHints = columns.map((col) => {
    let hint = col.type;
    if (col.required) hint += " (required)";
    if (col.enumValues) hint = `${hint}: ${col.enumValues.join("|")}`;
    return hint;
  });

  // Example data row
  const exampleRow = columns.map((col) => exampleData?.[col.dbField] || "");

  const rows = [headers.join(","), typeHints.join(","), exampleRow.join(",")];

  return rows.join("\n");
}

/**
 * Download CSV file
 */
export function downloadCSV(filename: string, content: string) {
  const blob = new Blob(["\ufeff" + content], {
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
}

/**
 * Export data to CSV
 */
export function exportToCSV(
  data: any[],
  columns: { header: string; field: string }[],
  filename: string,
) {
  if (data.length === 0) {
    throw new Error("No data to export");
  }

  // Header row
  const headers = columns.map((col) => col.header);

  // Data rows
  const rows = data.map((row) => {
    return columns.map((col) => {
      const value = row[col.field];

      // Handle null/undefined
      if (value === null || value === undefined) return "";

      // Handle arrays
      if (Array.isArray(value)) return value.join("; ");

      // Handle dates
      if (value instanceof Date) return value.toISOString().split("T")[0];

      // Handle strings with commas - wrap in quotes
      const strValue = value.toString();
      if (
        strValue.includes(",") ||
        strValue.includes('"') ||
        strValue.includes("\n")
      ) {
        return `"${strValue.replace(/"/g, '""')}"`;
      }

      return strValue;
    });
  });

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  downloadCSV(filename, csvContent);
}
