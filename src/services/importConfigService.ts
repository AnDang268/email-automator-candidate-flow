/**
 * Import Configuration Service
 *
 * Loads import mappings from app_config table (NO HARDCODING)
 * All sheet mappings, column mappings, and transformations are stored in database
 */

import { supabase } from "@/integrations/supabase/client";

export interface ImportColumnMapping {
  excelColumn: string | number;
  dbField: string;
  transform?: string; // Name of transform function
  required?: boolean;
  defaultValue?: any;
}

export interface ImportSheetConfig {
  sheetIndex: number;
  sheetName?: string;
  targetTable: "contracts" | "assets" | "user_resources" | "network_devices";
  skipRows: number;
  columnMappings: ImportColumnMapping[];
  defaultValues: Record<string, any>;
  rowValidator?: string; // JavaScript function as string
  uniqueKeyPrefix: string;
  enabled: boolean;
}

/**
 * Load import configurations from app_config
 */
export async function loadImportConfigs(): Promise<ImportSheetConfig[]> {
  const { data, error } = await supabase
    .from("app_config")
    .select("*")
    .eq("category", "import_mapping")
    .eq("is_active", true)
    .eq("data_type", "json");

  if (error) {
    console.error("Failed to load import configs:", error);
    return [];
  }

  if (!data || data.length === 0) {
    console.warn("No import configs found in database, using fallback");
    return getFallbackConfigs();
  }

  // Parse JSON configs
  const configs: ImportSheetConfig[] = [];
  for (const config of data) {
    try {
      const parsed = JSON.parse(config.value || "{}");
      if (parsed.enabled !== false) {
        configs.push(parsed);
      }
    } catch (e) {
      console.error(`Failed to parse config ${config.key}:`, e);
    }
  }

  return configs.sort((a, b) => a.sheetIndex - b.sheetIndex);
}

/**
 * Transform functions - can be extended via app_config
 */
export const transforms: Record<
  string,
  (value: any, row?: any, index?: number) => any
> = {
  // Date transformers
  parseDate: (value: any) => {
    if (!value) return null;
    if (typeof value === "number") {
      // Excel serial date
      const date = new Date((value - 25569) * 86400 * 1000);
      return date.toISOString().split("T")[0];
    }
    if (typeof value === "string") {
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date.toISOString().split("T")[0];
    }
    return null;
  },

  // String transformers
  trim: (value: any) => (typeof value === "string" ? value.trim() : value),
  uppercase: (value: any) =>
    typeof value === "string" ? value.toUpperCase() : value,
  lowercase: (value: any) =>
    typeof value === "string" ? value.toLowerCase() : value,
  truncate100: (value: any) =>
    typeof value === "string" ? value.substring(0, 100) : value,
  truncate255: (value: any) =>
    typeof value === "string" ? value.substring(0, 255) : value,

  // Null/empty handlers
  nullIfEmpty: (value: any) =>
    value === "" || value === null || value === undefined ? null : value,
  defaultIfEmpty: (value: any) => value || "N/A",

  // Number transformers
  parseInt: (value: any) => {
    const num = parseInt(String(value));
    return isNaN(num) ? null : num;
  },
  parseFloat: (value: any) => {
    const num = parseFloat(String(value));
    return isNaN(num) ? null : num;
  },
};

/**
 * Apply transformation to a value
 */
export function applyTransform(
  value: any,
  transformName?: string,
  row?: any,
  index?: number,
): any {
  if (!transformName) return value;

  const transform = transforms[transformName];
  if (!transform) {
    console.warn(`Transform function '${transformName}' not found`);
    return value;
  }

  return transform(value, row, index);
}

/**
 * Generate unique key for a row
 */
export function generateUniqueKey(
  prefix: string,
  row: any,
  index: number,
): string {
  return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`;
}

/**
 * Validate row based on validator function
 */
export function validateRow(row: any, validatorCode?: string): boolean {
  if (!validatorCode) return true;

  try {
    // Create function from string
    const validatorFn = new Function("row", validatorCode);
    return validatorFn(row);
  } catch (e) {
    console.error("Row validation error:", e);
    return true; // On error, allow row
  }
}

/**
 * Fallback configs if database is empty
 * These should be inserted into app_config during setup
 */
function getFallbackConfigs(): ImportSheetConfig[] {
  return [
    // Contracts - Sheet 0: Internet
    {
      sheetIndex: 0,
      targetTable: "contracts",
      skipRows: 1,
      columnMappings: [
        { excelColumn: 0, dbField: "location" },
        { excelColumn: 6, dbField: "counterparty_name", required: true },
        { excelColumn: 7, dbField: "payment_terms" },
        { excelColumn: 8, dbField: "notes" },
        { excelColumn: 2, dbField: "admin_username" },
        { excelColumn: 3, dbField: "admin_password" },
      ],
      defaultValues: {
        contract_type: "SERVICE",
        department: "IT",
        status: "ACTIVE",
      },
      uniqueKeyPrefix: "NET",
      enabled: true,
    },

    // Add more fallback configs here...
  ];
}

/**
 * Initialize import configs in database
 * Should be called once during setup
 */
export async function initializeImportConfigs() {
  const configs = [
    // === CONTRACTS (4 sheets) ===
    {
      key: "import_sheet_0_internet",
      value: JSON.stringify({
        sheetIndex: 0,
        sheetName: "Internet, vien thong",
        targetTable: "contracts",
        skipRows: 1,
        columnMappings: [
          { excelColumn: 0, dbField: "location" },
          { excelColumn: 6, dbField: "counterparty_name", required: true },
          { excelColumn: 7, dbField: "payment_terms" },
          { excelColumn: 8, dbField: "notes" },
          { excelColumn: 2, dbField: "admin_username" },
          { excelColumn: 3, dbField: "admin_password" },
        ],
        defaultValues: {
          contract_type: "SERVICE",
          department: "IT",
          status: "ACTIVE",
          start_date: new Date().toISOString().split("T")[0],
        },
        rowValidator: 'return row[6] && row[6] !== "Nhà mạng";',
        uniqueKeyPrefix: "NET",
        enabled: true,
      }),
      description: "Import mapping for Internet contracts (Sheet 0)",
      category: "import_mapping",
      data_type: "json",
      is_public: false,
      is_active: true,
    },

    {
      key: "import_sheet_1_email_tflexvn",
      value: JSON.stringify({
        sheetIndex: 1,
        sheetName: "Email Tflexvn",
        targetTable: "contracts",
        skipRows: 3,
        columnMappings: [
          {
            excelColumn: 0,
            dbField: "contract_title",
            transform: "truncate100",
          },
        ],
        defaultValues: {
          contract_type: "SERVICE",
          department: "IT",
          status: "ACTIVE",
          counterparty_name: "Email Provider",
        },
        uniqueKeyPrefix: "EMAIL",
        enabled: true,
      }),
      description: "Import mapping for Email Tflexvn contracts (Sheet 1)",
      category: "import_mapping",
      data_type: "json",
      is_public: false,
      is_active: true,
    },

    {
      key: "import_sheet_4_website_domain",
      value: JSON.stringify({
        sheetIndex: 4,
        sheetName: "Website Domain",
        targetTable: "contracts",
        skipRows: 1,
        columnMappings: [
          {
            excelColumn: 1,
            dbField: "contract_title",
            required: true,
            transform: "truncate100",
          },
          { excelColumn: 2, dbField: "counterparty_name" },
          { excelColumn: 5, dbField: "notes" },
        ],
        defaultValues: {
          contract_type: "DOMAIN",
          department: "IT",
          status: "ACTIVE",
        },
        rowValidator: 'return row[1] && row[1] !== "Nội dung";',
        uniqueKeyPrefix: "WEB",
        enabled: true,
      }),
      description: "Import mapping for Website Domain contracts (Sheet 4)",
      category: "import_mapping",
      data_type: "json",
      is_public: false,
      is_active: true,
    },

    {
      key: "import_sheet_5_misa",
      value: JSON.stringify({
        sheetIndex: 5,
        sheetName: "Misa Amis",
        targetTable: "contracts",
        skipRows: 3,
        columnMappings: [
          { excelColumn: 2, dbField: "contract_title" },
          { excelColumn: 3, dbField: "notes" },
        ],
        defaultValues: {
          contract_type: "SERVICE",
          department: "IT",
          status: "ACTIVE",
          counterparty_name: "MISA",
        },
        rowValidator: 'return row[3] && row[3] !== "Email";',
        uniqueKeyPrefix: "MISA",
        enabled: true,
      }),
      description: "Import mapping for MISA contracts (Sheet 5)",
      category: "import_mapping",
      data_type: "json",
      is_public: false,
      is_active: true,
    },

    // TODO: Add remaining sheets (assets, user resources)
  ];

  for (const config of configs) {
    const { error } = await supabase
      .from("app_config")
      .upsert(config, { onConflict: "key" });

    if (error) {
      console.error(`Failed to insert config ${config.key}:`, error);
    } else {
      console.log(`✅ Inserted config: ${config.key}`);
    }
  }

  return configs.length;
}
