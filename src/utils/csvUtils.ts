/**
 * CSV Parsing Utility
 * Purpose: Simple wrapper around csv-parse for employee/generic CSV imports
 */

import { parse } from "csv-parse/sync";

export interface ParseCSVResult {
  records: any[];
  errors: Array<{
    row: number;
    message: string;
  }>;
}

/**
 * Parse CSV text to array of objects
 * @param csvText - Raw CSV string
 * @returns Object with records array and errors array
 */
export function parseCSV(csvText: string): ParseCSVResult {
  const errors: Array<{ row: number; message: string }> = [];
  let records: any[] = [];

  try {
    records = parse(csvText, {
      columns: true, // First row as headers
      skip_empty_lines: true,
      bom: true, // Handle UTF-8 BOM
      relax_quotes: true,
      relax_column_count: true,
      trim: true, // Trim whitespace
      on_record: (record, context) => {
        // Validate each record has at least one non-empty value
        const hasData = Object.values(record).some(
          (val) => val && String(val).trim() !== "",
        );
        if (!hasData) {
          errors.push({
            row: context.lines,
            message: "Empty row - all fields blank",
          });
          return null; // Skip empty rows
        }
        return record;
      },
    });
  } catch (error: any) {
    errors.push({
      row: 0,
      message: `CSV parse failed: ${error.message}`,
    });
  }

  return { records, errors };
}

/**
 * Parse CSV file to array of objects
 * @param file - File object from input
 * @returns Promise with parsed records
 */
export async function parseCSVFile(file: File): Promise<ParseCSVResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const result = parseCSV(text);
        resolve(result);
      } catch (error: any) {
        reject(new Error(`File read error: ${error.message}`));
      }
    };

    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}
