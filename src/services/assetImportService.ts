/**
 * Asset Import Service
 * Handles importing asset data from various sources
 */

import { supabase } from "@/integrations/supabase/client";

// Types for import system
export interface ColumnMapping {
  [sourceColumn: string]: string; // Maps source column to database field
}

export interface ImportResult {
  success: boolean;
  imported_count: number;
  failed_count: number;
  errors: ImportError[];
  batch_id?: string;
  summary: ImportSummary;
}

export interface ImportError {
  row: number;
  field: string;
  value: any;
  error: string;
}

export interface ImportSummary {
  total_rows: number;
  successful_imports: number;
  failed_imports: number;
  duplicate_skipped: number;
  warnings: string[];
}

export interface AssetData {
  asset_code?: string;
  asset_name: string;
  category?: string;
  subcategory?: string;
  department: string;
  location?: string;
  employee_id?: string;
  purchase_date?: string;
  purchase_price?: number;
  supplier?: string;
  manufacturer?: string;
  model?: string;
  serial_number?: string;
  warranty_start_date?: string;
  warranty_end_date?: string;
  warranty_provider?: string;
  status?: string;
  condition?: string;
  notes?: string;
  label_asset_code?: string;
  [key: string]: any; // Allow additional fields
}

export interface GoogleSheetsConfig {
  spreadsheet_id: string;
  sheet_name?: string;
  range?: string;
  has_header: boolean;
  skip_rows?: number;
}

export class AssetImportService {
  constructor() {
    // no initialization needed
  }

  /**
   * Import assets from Google Sheets
   */
  async importFromGoogleSheets(
    config: GoogleSheetsConfig,
    mapping: ColumnMapping,
  ): Promise<ImportResult> {
    try {
      // In a real implementation, this would fetch from Google Sheets API
      // For now, we'll return mock data to demonstrate the flow
      console.log("🔗 Fetching from Google Sheets:", config.spreadsheet_id);

      const mockData = this.generateMockDataFromGoogleSheets();
      return await this.processImportData(mockData, mapping, "GOOGLE_SHEETS");
    } catch (error: any) {
      console.error("❌ Google Sheets import error:", error);
      return {
        success: false,
        imported_count: 0,
        failed_count: 0,
        errors: [
          {
            row: 0,
            field: "google_sheets",
            value: config.spreadsheet_id,
            error: error.message,
          },
        ],
        summary: {
          total_rows: 0,
          successful_imports: 0,
          failed_imports: 0,
          duplicate_skipped: 0,
          warnings: [error.message],
        },
      };
    }
  }

  /**
   * Import assets from uploaded file (Excel/CSV)
   */
  async importFromFile(
    file: File,
    mapping: ColumnMapping,
  ): Promise<ImportResult> {
    try {
      const fileType = file.name.split(".").pop()?.toLowerCase();
      let data: any[] = [];

      if (fileType === "csv") {
        data = await this.parseCSVFile(file);
      } else if (fileType === "xlsx" || fileType === "xls") {
        data = await this.parseExcelFile(file);
      } else {
        throw new Error(
          "Unsupported file type. Please use CSV or Excel files.",
        );
      }

      return await this.processImportData(data, mapping, "FILE_UPLOAD");
    } catch (error: any) {
      // Cast error to 'any'
      console.error("❌ File import error:", error);
      return {
        success: false,
        imported_count: 0,
        failed_count: 0,
        errors: [
          { row: 0, field: "file", value: file.name, error: error.message },
        ],
        summary: {
          total_rows: 0,
          successful_imports: 0,
          failed_imports: 0,
          duplicate_skipped: 0,
          warnings: [error.message],
        },
      };
    }
  }

  /**
   * Process and validate import data
   */
  private async processImportData(
    rawData: any[],
    mapping: ColumnMapping,
    sourceType: string,
  ): Promise<ImportResult> {
    const errors: ImportError[] = [];
    const warnings: string[] = [];
    let successCount = 0;
    let failCount = 0;
    let duplicateCount = 0;

    // Create import batch record
    const batchId = await this.createImportBatch(
      sourceType,
      rawData.length,
      mapping,
    );

    // Process each row
    for (let i = 0; i < rawData.length; i++) {
      try {
        const row = rawData[i];

        // Map columns to database fields
        const mappedData = this.mapRowData(row, mapping);

        // Validate data
        const validation = this.validateAssetData(mappedData);
        if (!validation.isValid) {
          validation.errors.forEach((error) => {
            errors.push({
              row: i + 1,
              field: error.field,
              value: error.value,
              error: error.message,
            });
          });
          failCount++;
          continue;
        }

        // Check for duplicates
        const duplicate = await this.checkDuplicate(mappedData);
        if (duplicate) {
          duplicateCount++;
          warnings.push(
            `Row ${i + 1}: Duplicate asset code ${mappedData.asset_code}`,
          );
          continue;
        }

        // Insert asset
        const { error: insertError } = await supabase
          .from("assets")
          .insert([this.prepareAssetForInsert(mappedData)]);

        if (insertError) {
          errors.push({
            row: i + 1,
            field: "database",
            value: "",
            error: insertError.message,
          });
          failCount++;
        } else {
          successCount++;
        }
      } catch (error: any) {
        errors.push({
          row: i + 1,
          field: "processing",
          value: "",
          error: error.message,
        });
        failCount++;
      }
    }

    // Update batch record
    await this.updateImportBatch(batchId, {
      successful_imports: successCount,
      failed_imports: failCount,
      duplicate_skipped: duplicateCount,
      status: errors.length > 0 ? "COMPLETED_WITH_ERRORS" : "COMPLETED",
    });

    return {
      success: successCount > 0,
      imported_count: successCount,
      failed_count: failCount,
      errors,
      batch_id: batchId,
      summary: {
        total_rows: rawData.length,
        successful_imports: successCount,
        failed_imports: failCount,
        duplicate_skipped: duplicateCount,
        warnings,
      },
    };
  }

  /**
   * Auto-detect columns from data
   */
  async detectColumns(data: any[]): Promise<ColumnMapping> {
    if (!data || data.length === 0) return {};

    const firstRow = data[0];
    const detectedMapping: ColumnMapping = {};

    // Common column patterns for Vietnamese asset management
    const columnPatterns = {
      asset_code: ["mã", "code", "id", "asset_code", "asset_id"],
      asset_name: [
        "tên",
        "name",
        "thiết bị",
        "device",
        "equipment",
        "asset_name",
      ],
      category: ["loại", "category", "type", "phân loại"],
      department: ["phòng ban", "bộ phận", "department", "dept", "division"],
      location: ["vị trí", "location", "địa điểm", "place", "room"],
      employee_id: ["người dùng", "assigned", "user", "owner", "sử dụng"],
      purchase_date: ["ngày mua", "purchase", "bought", "date", "mua"],
      purchase_price: ["giá", "price", "cost", "tiền", "value"],
      supplier: ["nhà cung cấp", "supplier", "vendor", "provider"],
      manufacturer: ["hãng", "manufacturer", "brand", "make"],
      model: ["model", "mẫu", "version"],
      serial_number: ["serial", "sn", "số serial", "number"],
      warranty_end_date: ["bảo hành", "warranty", "hết hạn", "expiry"],
      status: ["trạng thái", "status", "state", "condition"],
      notes: ["ghi chú", "notes", "comment", "remark", "description"],
      label_asset_code: [
        "mã in tem",
        "mã nhãn",
        "label code",
        "label_asset_code",
      ],
    };

    // Auto-detect based on column names
    Object.keys(firstRow).forEach((column) => {
      const columnLower = column.toLowerCase();

      for (const [dbField, patterns] of Object.entries(columnPatterns)) {
        if (patterns.some((pattern) => columnLower.includes(pattern))) {
          detectedMapping[column] = dbField;
          break;
        }
      }
    });

    return detectedMapping;
  }

  /**
   * Validate asset data
   */
  private validateAssetData(data: AssetData): {
    isValid: boolean;
    errors: Array<{ field: string; value: any; message: string }>;
  } {
    const errors: Array<{ field: string; value: any; message: string }> = [];

    // Required fields validation
    if (!data.asset_name || data.asset_name.trim() === "") {
      errors.push({
        field: "asset_name",
        value: data.asset_name,
        message: "Tên thiết bị là bắt buộc",
      });
    }

    if (!data.department || data.department.trim() === "") {
      errors.push({
        field: "department",
        value: data.department,
        message: "Bộ phận là bắt buộc",
      });
    }

    // Data type validation
    if (data.purchase_price && isNaN(Number(data.purchase_price))) {
      errors.push({
        field: "purchase_price",
        value: data.purchase_price,
        message: "Giá mua phải là số",
      });
    }

    // Date validation
    if (data.purchase_date && !this.isValidDate(data.purchase_date)) {
      errors.push({
        field: "purchase_date",
        value: data.purchase_date,
        message: "Ngày mua không hợp lệ",
      });
    }

    if (data.warranty_end_date && !this.isValidDate(data.warranty_end_date)) {
      errors.push({
        field: "warranty_end_date",
        value: data.warranty_end_date,
        message: "Ngày hết bảo hành không hợp lệ",
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check for duplicate assets
   */
  private async checkDuplicate(data: AssetData): Promise<boolean> {
    if (!data.asset_code) return false;

    const { data: existing, error } = await supabase
      .from("assets")
      .select("id")
      .eq("asset_code", data.asset_code)
      .limit(1);

    if (error) {
      console.error("Error checking duplicates:", error);
      return false;
    }

    return existing && existing.length > 0;
  }

  /**
   * Map row data using column mapping
   */
  private mapRowData(row: any, mapping: ColumnMapping): AssetData {
    const mappedData: AssetData = {
      asset_name: "",
      department: "",
    };

    Object.entries(mapping).forEach(([sourceColumn, targetField]) => {
      if (row[sourceColumn] !== undefined && row[sourceColumn] !== null) {
        mappedData[targetField] = row[sourceColumn];
      }
    });

    return mappedData;
  }

  /**
   * Prepare asset data for database insert (Updated for new schema)
   */
  private prepareAssetForInsert(data: AssetData): any {
    const category = this.standardizeCategory(data.category);
    const asset_class = this.determineAssetClass(category);

    return {
      asset_code:
        data.asset_code || this.generateAssetCode(data.department, category),
      asset_name: data.asset_name,
      asset_class: asset_class,
      category: category,
      subcategory: data.subcategory,
      department: this.standardizeDepartment(data.department),
      location: data.location,
      purchase_date: this.parseDate(data.purchase_date),
      purchase_price: data.purchase_price ? Number(data.purchase_price) : null,
      supplier: data.supplier,
      manufacturer: data.manufacturer,
      model: data.model,
      serial_number: data.serial_number,
      warranty_start_date: this.parseDate(data.warranty_start_date),
      warranty_end_date: this.parseDate(data.warranty_end_date),
      warranty_provider: data.warranty_provider,
      status: this.standardizeStatus(data.status) || "ACTIVE",
      condition: this.standardizeCondition(data.condition) || "GOOD",
      notes: data.notes,
      label_asset_code: data.label_asset_code,
      imported_from: "IMPORT",
      created_at: new Date().toISOString(),
    };
  }

  /**
   * Determine asset class based on category
   */
  private determineAssetClass(
    category: string,
  ): "PHYSICAL" | "DIGITAL" | "CONSUMABLE" {
    // SOFTWARE is DIGITAL
    if (category === "SOFTWARE") {
      return "DIGITAL";
    }

    // CABLE and ACCESSORY are CONSUMABLE
    if (category === "CABLE" || category === "ACCESSORY") {
      return "CONSUMABLE";
    }

    // Everything else is PHYSICAL (COMPUTER, SERVER, MOBILE, PRINTER, CAMERA, MEETING_EQUIPMENT, OTHER)
    return "PHYSICAL";
  }

  /**
   * Generate asset code if not provided
   */
  private generateAssetCode(department: string, category?: string): string {
    const deptCode = this.getDepartmentCode(department);
    const catCode = this.getCategoryCode(category);
    const timestamp = Date.now().toString().slice(-6);

    return `${deptCode}${catCode}${timestamp}`;
  }

  /**
   * Standardize department names
   */
  private standardizeDepartment(department: string): string {
    if (!department) return "ADMIN";

    const deptMap: { [key: string]: string } = {
      it: "IT",
      "công nghệ": "IT",
      technology: "IT",
      hr: "HR",
      "nhân sự": "HR",
      "human resources": "HR",
      sales: "SALES",
      "bán hàng": "SALES",
      "kinh doanh": "SALES",
      marketing: "MARKETING",
      operations: "OPERATIONS",
      "vận hành": "OPERATIONS",
      finance: "FINANCE",
      "tài chính": "FINANCE",
      admin: "ADMIN",
      "hành chính": "ADMIN",
    };

    const normalized = department.toLowerCase().trim();
    return deptMap[normalized] || "ADMIN";
  }

  /**
   * Standardize asset categories (Updated for new schema)
   */
  private standardizeCategory(category?: string): string {
    if (!category) return "OTHER";

    const categoryMap: { [key: string]: string } = {
      // Computer & Laptop
      laptop: "COMPUTER",
      "máy tính": "COMPUTER",
      computer: "COMPUTER",
      pc: "COMPUTER",
      desktop: "COMPUTER",
      workstation: "COMPUTER",

      // Server
      server: "SERVER",
      "máy chủ": "SERVER",

      // Mobile devices
      mobile: "MOBILE",
      phone: "MOBILE",
      "điện thoại": "MOBILE",
      smartphone: "MOBILE",
      tablet: "MOBILE",
      ipad: "MOBILE",

      // Printer
      printer: "PRINTER",
      "máy in": "PRINTER",
      photocopy: "PRINTER",
      scanner: "PRINTER",

      // Camera
      camera: "CAMERA",
      webcam: "CAMERA",
      cctv: "CAMERA",

      // Meeting equipment
      projector: "MEETING_EQUIPMENT",
      "máy chiếu": "MEETING_EQUIPMENT",
      tv: "MEETING_EQUIPMENT",
      screen: "MEETING_EQUIPMENT",
      whiteboard: "MEETING_EQUIPMENT",

      // Software
      software: "SOFTWARE",
      "phần mềm": "SOFTWARE",
      license: "SOFTWARE",
      subscription: "SOFTWARE",

      // Cable & Accessories
      cable: "CABLE",
      dây: "CABLE",
      cáp: "CABLE",
      accessory: "ACCESSORY",
      "phụ kiện": "ACCESSORY",
      mouse: "ACCESSORY",
      keyboard: "ACCESSORY",
      "bàn phím": "ACCESSORY",
      chuột: "ACCESSORY",
      monitor: "ACCESSORY",
      "màn hình": "ACCESSORY",
    };

    const normalized = category.toLowerCase().trim();
    return categoryMap[normalized] || "OTHER";
  }

  /**
   * Standardize asset status
   */
  private standardizeStatus(status?: string): string | null {
    if (!status) return null;

    const statusMap: { [key: string]: string } = {
      active: "ACTIVE",
      "hoạt động": "ACTIVE",
      "đang dùng": "ACTIVE",
      maintenance: "MAINTENANCE",
      "bảo trì": "MAINTENANCE",
      "sửa chữa": "MAINTENANCE",
      retired: "RETIRED",
      hỏng: "DAMAGED",
      damaged: "DAMAGED",
      lost: "LOST",
      mất: "LOST",
    };

    const normalized = status.toLowerCase().trim();
    return statusMap[normalized] || "ACTIVE";
  }

  /**
   * Standardize asset condition
   */
  private standardizeCondition(condition?: string): string | null {
    if (!condition) return null;

    const conditionMap: { [key: string]: string } = {
      new: "NEW",
      mới: "NEW",
      good: "GOOD",
      tốt: "GOOD",
      fair: "FAIR",
      khá: "FAIR",
      poor: "POOR",
      kém: "POOR",
      broken: "BROKEN",
      hỏng: "BROKEN",
    };

    const normalized = condition.toLowerCase().trim();
    return conditionMap[normalized] || "GOOD";
  }

  /**
   * Parse date from various formats
   */
  private parseDate(dateString?: string): string | null {
    if (!dateString) return null;

    try {
      // Handle Vietnamese date formats
      const cleanDate = dateString.toString().trim();

      // DD/MM/YYYY format
      if (cleanDate.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
        const [day, month, year] = cleanDate.split("/");
        return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      }

      // YYYY-MM-DD format (already correct)
      if (cleanDate.match(/^\d{4}-\d{1,2}-\d{1,2}$/)) {
        return cleanDate;
      }

      // Try to parse as Date object
      const parsed = new Date(cleanDate);
      if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().split("T")[0];
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Validate date format
   */
  private isValidDate(dateString: string): boolean {
    return this.parseDate(dateString) !== null;
  }

  /**
   * Generate department code for asset codes
   */
  private getDepartmentCode(department: string): string {
    const codes: { [key: string]: string } = {
      IT: "IT",
      HR: "HR",
      SALES: "SL",
      MARKETING: "MK",
      OPERATIONS: "OP",
      FINANCE: "FN",
      ADMIN: "AD",
    };

    return codes[department] || "GN";
  }

  /**
   * Generate category code for asset codes (Updated for new schema)
   */
  private getCategoryCode(category?: string): string {
    const codes: { [key: string]: string } = {
      COMPUTER: "CP",
      SERVER: "SV",
      MOBILE: "MB",
      PRINTER: "PR",
      CAMERA: "CM",
      MEETING_EQUIPMENT: "ME",
      SOFTWARE: "SW",
      CABLE: "CB",
      ACCESSORY: "AC",
      OTHER: "OT",
    };

    return codes[category || "OTHER"] || "OT";
  }

  /**
   * Create import batch record
   */
  private async createImportBatch(
    sourceType: string,
    totalRows: number,
    mapping: ColumnMapping,
  ): Promise<string> {
    const { data, error } = await supabase
      .from("asset_import_batches")
      .insert([
        {
          source_type: sourceType,
          total_rows: totalRows,
          column_mapping: mapping,
          status: "PROCESSING",
        },
      ])
      .select("id")
      .single();

    if (error) {
      console.error("Error creating import batch:", error);
      throw error;
    }

    return data.id;
  }

  /**
   * Update import batch with results
   */
  private async updateImportBatch(
    batchId: string,
    updates: any,
  ): Promise<void> {
    const { error } = await supabase
      .from("asset_import_batches")
      .update({
        ...updates,
        import_completed_at: new Date().toISOString(),
      })
      .eq("id", batchId);

    if (error) {
      console.error("Error updating import batch:", error);
    }
  }

  /**
   * Parse CSV file
   */
  private async parseCSVFile(file: File): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const csv = e.target?.result as string;
          const lines = csv.split("\n");
          const headers = lines[0]
            .split(",")
            .map((h) => h.trim().replace(/"/g, ""));

          const data = lines
            .slice(1)
            .filter((line) => line.trim())
            .map((line) => {
              const values = line
                .split(",")
                .map((v) => v.trim().replace(/"/g, ""));
              const row: any = {};
              headers.forEach((header, index) => {
                row[header] = values[index] || "";
              });
              return row;
            });

          resolve(data);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  /**
   * Parse Excel file (placeholder - would need xlsx library)
   */
  private async parseExcelFile(_file: File): Promise<any[]> {
    // This would require xlsx library integration
    // For now, return empty array with error
    throw new Error(
      "Excel import requires xlsx library. Please convert to CSV format.",
    );
  }

  /**
   * Generate mock data for testing (based on typical Vietnamese asset management)
   */
  private generateMockDataFromGoogleSheets(): any[] {
    return [
      {
        "Mã tài sản": "IT001",
        "Tên thiết bị": 'MacBook Pro 16"',
        Loại: "Laptop",
        "Bộ phận": "IT",
        "Người dùng": "Nguyễn Văn A",
        "Ngày mua": "15/01/2024",
        "Giá mua": "50000000",
        "Nhà cung cấp": "FPT Shop",
        "Bảo hành đến": "15/01/2027",
        "Trạng thái": "Đang dùng",
        "Ghi chú": "Laptop cho developer",
      },
      {
        "Mã tài sản": "OP001",
        "Tên thiết bị": "Máy photocopy Canon",
        Loại: "Thiết bị văn phòng",
        "Bộ phận": "Admin",
        "Vị trí": "Tầng 1",
        "Ngày mua": "10/03/2024",
        "Giá mua": "15000000",
        "Nhà cung cấp": "Canon Vietnam",
        "Bảo hành đến": "10/03/2026",
        "Trạng thái": "Hoạt động",
        "Ghi chú": "Bảo trì định kỳ 6 tháng",
      },
    ];
  }
}
