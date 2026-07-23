/**
 * Generic Import Engine
 *
 * Config-driven import system - NO HARDCODING
 * All logic is driven by configurations loaded from database
 */

import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import {
  ImportSheetConfig,
  loadImportConfigs,
  applyTransform,
  generateUniqueKey,
  validateRow,
} from "./importConfigService";

export interface ImportResult {
  success: boolean;
  table: string;
  sheet: string;
  sheetIndex: number;
  recordsProcessed: number;
  recordsInserted: number;
  recordsFailed: number;
  error?: string;
  details?: any;
}

/**
 * Main import function - completely config-driven
 */
export async function importFromExcel(
  file: File,
  onProgress?: (result: ImportResult) => void,
): Promise<ImportResult[]> {
  const results: ImportResult[] = [];

  try {
    // Step 1: Load configurations from database
    console.log("📋 Loading import configurations from database...");
    const configs = await loadImportConfigs();

    if (configs.length === 0) {
      throw new Error(
        "No import configurations found. Please initialize import configs first.",
      );
    }

    console.log(`✅ Loaded ${configs.length} sheet configurations`);

    // Step 2: Parse Excel file
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer);

    console.log(
      `📊 Excel file loaded: ${workbook.SheetNames.length} sheets found`,
    );

    // Step 3: Process each sheet based on config
    for (const config of configs) {
      if (!config.enabled) {
        console.log(`⏭️ Skipping disabled sheet ${config.sheetIndex}`);
        continue;
      }

      const result = await processSheet(workbook, config);
      results.push(result);

      if (onProgress) {
        onProgress(result);
      }
    }

    return results;
  } catch (error: any) {
    console.error("❌ Import error:", error);
    results.push({
      success: false,
      table: "all",
      sheet: "all",
      sheetIndex: -1,
      recordsProcessed: 0,
      recordsInserted: 0,
      recordsFailed: 0,
      error: error.message,
    });
    return results;
  }
}

/**
 * Process a single sheet based on its configuration
 */
async function processSheet(
  workbook: XLSX.WorkBook,
  config: ImportSheetConfig,
): Promise<ImportResult> {
  const result: ImportResult = {
    success: false,
    table: config.targetTable,
    sheet: config.sheetName || `Sheet ${config.sheetIndex}`,
    sheetIndex: config.sheetIndex,
    recordsProcessed: 0,
    recordsInserted: 0,
    recordsFailed: 0,
  };

  try {
    // Get sheet by index
    const sheetName = workbook.SheetNames[config.sheetIndex];
    if (!sheetName) {
      throw new Error(`Sheet at index ${config.sheetIndex} not found`);
    }

    const sheet = workbook.Sheets[sheetName];
    const rawData = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: "",
    }) as any[][];

    console.log(`\n📄 Processing ${sheetName} (${rawData.length} rows)`);

    // Parse rows
    const records = [];
    for (let i = config.skipRows; i < rawData.length; i++) {
      const row = rawData[i];
      result.recordsProcessed++;

      // Skip empty rows
      if (!row || row.every((cell) => !cell)) {
        continue;
      }

      // Validate row
      if (config.rowValidator && !validateRow(row, config.rowValidator)) {
        continue;
      }

      // Parse row data
      const record = parseRow(row, config, i);
      if (record) {
        records.push(record);
      }
    }

    console.log(
      `✓ Parsed ${records.length} valid records from ${result.recordsProcessed} rows`,
    );

    // Insert to database
    if (records.length > 0) {
      const { data, error } = await supabase
        .from(config.targetTable)
        .insert(records)
        .select();

      if (error) {
        throw error;
      }

      result.recordsInserted = data?.length || 0;
      result.success = true;
      console.log(
        `✅ Inserted ${result.recordsInserted} records into ${config.targetTable}`,
      );
    } else {
      result.success = true;
      console.log(`⚠️ No records to insert from ${sheetName}`);
    }
  } catch (error: any) {
    result.success = false;
    result.error = error.message;
    result.recordsFailed = result.recordsProcessed - result.recordsInserted;
    console.error(`❌ Error processing ${config.targetTable}:`, error.message);
  }

  return result;
}

/**
 * Parse a single row based on column mappings
 */
function parseRow(
  row: any[],
  config: ImportSheetConfig,
  rowIndex: number,
): Record<string, any> | null {
  try {
    const record: Record<string, any> = {};

    // Apply default values first
    if (config.defaultValues) {
      Object.assign(record, config.defaultValues);
    }

    // Apply column mappings
    for (const mapping of config.columnMappings) {
      let value = row[mapping.excelColumn as number];

      // Apply transformation if specified
      if (mapping.transform) {
        value = applyTransform(value, mapping.transform, row, rowIndex);
      }

      // Handle required fields
      if (mapping.required && !value) {
        console.warn(
          `Row ${rowIndex}: Required field ${mapping.dbField} is missing`,
        );
        return null;
      }

      // Use default value if provided and value is empty
      if (!value && mapping.defaultValue !== undefined) {
        value = mapping.defaultValue;
      }

      record[mapping.dbField] = value;
    }

    // Generate unique key (contract_number, asset_code, etc.)
    const uniqueKeyField = getUniqueKeyField(config.targetTable);
    if (!record[uniqueKeyField]) {
      record[uniqueKeyField] = generateUniqueKey(
        config.uniqueKeyPrefix,
        row,
        rowIndex,
      );
    }

    // Special handling: Generate title if missing
    if (config.targetTable === "contracts" && !record.contract_title) {
      record.contract_title = generateContractTitle(record, row);
    }
    if (config.targetTable === "assets" && !record.asset_name) {
      record.asset_name = generateAssetName(record, row);
    }
    if (config.targetTable === "user_resources" && !record.resource_name) {
      record.resource_name = generateResourceName(record, row);
    }

    return record;
  } catch (error) {
    console.error(`Error parsing row ${rowIndex}:`, error);
    return null;
  }
}

/**
 * Get the unique key field name for each table
 */
function getUniqueKeyField(table: string): string {
  switch (table) {
    case "contracts":
      return "contract_number";
    case "assets":
      return "asset_code";
    case "user_resources":
      return "resource_id";
    case "network_devices":
      return "device_code";
    default:
      return "id";
  }
}

/**
 * Generate contract title if missing
 */
function generateContractTitle(record: any, row: any[]): string {
  if (record.counterparty_name && record.location) {
    return `${record.contract_type} - ${record.counterparty_name} - ${record.location}`;
  }
  if (record.counterparty_name) {
    return `${record.contract_type} - ${record.counterparty_name}`;
  }
  return `${record.contract_type} Contract`;
}

/**
 * Generate asset name if missing
 */
function generateAssetName(record: any, row: any[]): string {
  if (record.manufacturer && record.model) {
    return `${record.manufacturer} ${record.model}`;
  }
  if (record.model) {
    return record.model;
  }
  return `${record.category} Asset`;
}

/**
 * Generate resource name if missing
 */
function generateResourceName(record: any, row: any[]): string {
  if (record.username) {
    return `${record.resource_type} - ${record.username}`;
  }
  if (record.employee_name) {
    return `${record.resource_type} - ${record.employee_name}`;
  }
  return `${record.resource_type} Resource`;
}

/**
 * Validate import results
 */
export function summarizeResults(results: ImportResult[]): {
  totalSheets: number;
  successfulSheets: number;
  failedSheets: number;
  totalRecordsInserted: number;
  totalRecordsFailed: number;
} {
  return {
    totalSheets: results.length,
    successfulSheets: results.filter((r) => r.success).length,
    failedSheets: results.filter((r) => !r.success).length,
    totalRecordsInserted: results.reduce(
      (sum, r) => sum + r.recordsInserted,
      0,
    ),
    totalRecordsFailed: results.reduce((sum, r) => sum + r.recordsFailed, 0),
  };
}
