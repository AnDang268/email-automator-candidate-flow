/**
 * Import/Export Component Types
 */

export interface ImportColumnMapping {
  csvHeader: string; // Column name in CSV/Excel
  dbField: string; // Database field name
  required: boolean; // Is this field required?
  type: "string" | "number" | "date" | "boolean" | "enum";
  enumValues?: string[]; // Allowed values for enum type
  transform?: (value: any, row: any, index: number) => any; // Transform function
  validate?: (value: any) => string | null; // Validation function, returns error message
}

export interface ImportConfig {
  tableName: string;
  columns: ImportColumnMapping[];
  generateCode?: (index: number) => string; // Auto-generate code function
  templateName: string;
  exampleData?: Record<string, any>;
}

export interface ImportResult {
  success: boolean;
  totalRows: number;
  successCount: number;
  errorCount: number;
  errors: ImportError[];
  insertedIds?: string[];
}

export interface ImportError {
  row: number;
  field?: string;
  message: string;
  value?: any;
}

export interface ExportConfig {
  tableName: string;
  columns: string[]; // DB field names to export
  filename: string;
  filters?: Record<string, any>;
}
