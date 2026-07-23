/**
 * Employee Import Service
 * Handles importing employee data from Excel/CSV into profiles table
 */

import { supabase } from "@/integrations/supabase/client";

export interface EmployeeData {
  employee_code?: string;
  full_name: string;
  email?: string;
  phone?: string;
  position?: string;
  department?: string;
  team?: string;
  manager_name?: string;
  office_location?: string;
  hire_date?: string;
  employment_status?: "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED";
  [key: string]: any;
}

export interface ImportResult {
  success: boolean;
  imported_count: number;
  failed_count: number;
  skipped_count: number;
  errors: ImportError[];
  summary: string;
}

export interface ImportError {
  row: number;
  field: string;
  value: any;
  error: string;
}

export class EmployeeImportService {
  /**
   * Import employees from array of data (OPTIMIZED with batch processing)
   */
  async importEmployees(data: EmployeeData[]): Promise<ImportResult> {
    const errors: ImportError[] = [];
    let successCount = 0;
    let failCount = 0;
    let skippedCount = 0;

    console.log(`🚀 Starting OPTIMIZED employee import: ${data.length} rows`);

    try {
      // Step 1: Fetch ALL existing employees at once (1 query instead of N queries)
      const emails = data
        .map((d) => d.email?.trim().toLowerCase())
        .filter(Boolean);
      const codes = data.map((d) => d.employee_code).filter(Boolean);

      const { data: existingEmployees } = await supabase
        .from("employees")
        .select("id, email, employee_code")
        .or(
          `email.in.(${emails.join(",")}),employee_code.in.(${codes.join(",")})`,
        );

      const existingEmails = new Set(
        existingEmployees?.map((e) => e.email?.toLowerCase()) || [],
      );
      const existingCodes = new Set(
        existingEmployees?.map((e) => e.employee_code) || [],
      );

      console.log(
        `  📊 Found ${existingEmails.size} existing emails, ${existingCodes.size} existing codes`,
      );

      // Step 2: Validate and prepare all rows (in memory, no DB calls)
      const validEmployees: any[] = [];

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const rowNumber = i + 1;

        try {
          // Validate required fields
          const validation = this.validateEmployeeData(row);
          if (!validation.isValid) {
            validation.errors.forEach((err) => {
              errors.push({
                row: rowNumber,
                field: err.field,
                value: err.value,
                error: err.message,
              });
            });
            failCount++;
            continue;
          }

          // Check if employee already exists (in memory check)
          const email = row.email?.trim().toLowerCase();
          const code = row.employee_code;

          if (
            (email && existingEmails.has(email)) ||
            (code && existingCodes.has(code))
          ) {
            skippedCount++;
            console.log(
              `  ⚠️  Row ${rowNumber}: Employee already exists - ${row.email || row.employee_code}`,
            );
            continue;
          }

          // Prepare employee data
          const employeeData = this.prepareEmployeeData(row);
          validEmployees.push(employeeData);
        } catch (error: any) {
          errors.push({
            row: rowNumber,
            field: "processing",
            value: "",
            error: error.message || "Unknown error",
          });
          failCount++;
        }
      }

      // Step 3: Batch insert ALL valid employees at once (1 query instead of N queries)
      if (validEmployees.length > 0) {
        console.log(
          `  📦 Batch inserting ${validEmployees.length} employees...`,
        );

        const { data: insertedData, error: insertError } = await supabase
          .from("employees")
          .insert(validEmployees)
          .select("id, full_name, email");

        if (insertError) {
          console.error("  ❌ Batch insert failed:", insertError);
          // If batch insert fails, fall back to individual inserts
          for (let i = 0; i < validEmployees.length; i++) {
            try {
              const { error: singleError } = await supabase
                .from("employees")
                .insert([validEmployees[i]]);

              if (singleError) {
                failCount++;
                errors.push({
                  row: i + 1,
                  field: "database",
                  value: "",
                  error: singleError.message,
                });
              } else {
                successCount++;
              }
            } catch (err: any) {
              failCount++;
            }
          }
        } else {
          successCount = insertedData?.length || validEmployees.length;
          console.log(`  ✅ Successfully imported ${successCount} employees`);
        }
      }
    } catch (error: any) {
      console.error("❌ Import failed:", error);
      errors.push({
        row: 0,
        field: "system",
        value: "",
        error: error.message || "System error during import",
      });
    }

    const summary = this.generateSummary(
      data.length,
      successCount,
      failCount,
      skippedCount,
    );

    return {
      success: successCount > 0,
      imported_count: successCount,
      failed_count: failCount,
      skipped_count: skippedCount,
      errors,
      summary,
    };
  }

  /**
   * Validate employee data
   */
  private validateEmployeeData(data: EmployeeData): {
    isValid: boolean;
    errors: Array<{ field: string; value: any; message: string }>;
  } {
    const errors: Array<{ field: string; value: any; message: string }> = [];

    // full_name is required
    if (!data.full_name || data.full_name.trim() === "") {
      errors.push({
        field: "full_name",
        value: data.full_name,
        message: "Tên nhân viên là bắt buộc",
      });
    }

    // Email validation (if provided)
    if (data.email && !this.isValidEmail(data.email)) {
      errors.push({
        field: "email",
        value: data.email,
        message: "Email không hợp lệ",
      });
    }

    // Phone validation (if provided)
    if (data.phone && !this.isValidPhone(data.phone)) {
      errors.push({
        field: "phone",
        value: data.phone,
        message: "Số điện thoại không hợp lệ",
      });
    }

    // Hire date validation
    if (data.hire_date && !this.isValidDate(data.hire_date)) {
      errors.push({
        field: "hire_date",
        value: data.hire_date,
        message: "Ngày tuyển dụng không hợp lệ",
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check if employee already exists
   */
  private async checkExistingEmployee(data: EmployeeData): Promise<boolean> {
    // Check by email if provided
    if (data.email) {
      const { data: existing, error } = await supabase
        .from("employees")
        .select("id")
        .eq("email", data.email)
        .limit(1);

      if (!error && existing && existing.length > 0) {
        return true;
      }
    }

    // Check by employee_code if provided
    if (data.employee_code) {
      const { data: existing, error } = await supabase
        .from("employees")
        .select("id")
        .eq("employee_code", data.employee_code)
        .limit(1);

      if (!error && existing && existing.length > 0) {
        return true;
      }
    }

    return false;
  }

  /**
   * Prepare employee data for database insert
   */
  private prepareEmployeeData(data: EmployeeData): any {
    return {
      // Core fields
      full_name: data.full_name.trim(),
      email: data.email?.trim().toLowerCase() || null,
      phone: this.formatPhone(data.phone),

      // Employee fields
      employee_code: data.employee_code || this.generateEmployeeCode(data),
      position: data.position || null,
      department: this.standardizeDepartment(data.department),
      team: data.team || null,
      office_location: data.office_location || null,

      // Dates
      hire_date: this.parseDate(data.hire_date) || null,

      // Status
      employment_status:
        this.standardizeEmploymentStatus(data.employment_status) || "ACTIVE",
      source: "IMPORT", // Mark as imported from CSV

      // Metadata
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Generate employee code if not provided
   */
  private generateEmployeeCode(data: EmployeeData): string {
    const deptCode = this.getDepartmentCode(data.department);
    const timestamp = Date.now().toString().slice(-6);
    return `${deptCode}${timestamp}`;
  }

  /**
   * Get department code for employee code generation
   */
  private getDepartmentCode(department?: string): string {
    const codes: { [key: string]: string } = {
      IT: "IT",
      HR: "HR",
      SALES: "SL",
      MARKETING: "MK",
      OPERATIONS: "OP",
      FINANCE: "FN",
      ADMIN: "AD",
    };

    const standardized = this.standardizeDepartment(department);
    return codes[standardized] || "EMP";
  }

  /**
   * Standardize department names
   */
  private standardizeDepartment(department?: string): string {
    if (!department) return "ADMIN";

    const deptMap: { [key: string]: string } = {
      it: "IT",
      "công nghệ": "IT",
      technology: "IT",
      "kỹ thuật": "IT",

      hr: "HR",
      "nhân sự": "HR",
      "human resources": "HR",

      sales: "SALES",
      "bán hàng": "SALES",
      "kinh doanh": "SALES",

      marketing: "MARKETING",
      "tiếp thị": "MARKETING",

      operations: "OPERATIONS",
      "vận hành": "OPERATIONS",

      finance: "FINANCE",
      "tài chính": "FINANCE",
      "kế toán": "FINANCE",

      admin: "ADMIN",
      "hành chính": "ADMIN",
      "quản trị": "ADMIN",
    };

    const normalized = department.toLowerCase().trim();
    return deptMap[normalized] || "ADMIN";
  }

  /**
   * Standardize employment status
   */
  private standardizeEmploymentStatus(
    status?: string,
  ): "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED" | null {
    if (!status) return null;

    const statusMap: {
      [key: string]: "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED";
    } = {
      active: "ACTIVE",
      "hoạt động": "ACTIVE",
      "đang làm": "ACTIVE",

      inactive: "INACTIVE",
      "không hoạt động": "INACTIVE",

      on_leave: "ON_LEAVE",
      "nghỉ phép": "ON_LEAVE",
      leave: "ON_LEAVE",

      terminated: "TERMINATED",
      "nghỉ việc": "TERMINATED",
      "đã nghỉ": "TERMINATED",
    };

    const normalized = status.toLowerCase().trim();
    return statusMap[normalized] || "ACTIVE";
  }

  /**
   * Format phone number
   */
  private formatPhone(phone?: string): string | null {
    if (!phone) return null;

    // Remove all non-digits
    const cleaned = phone.toString().replace(/\D/g, "");

    // Add +84 prefix for Vietnamese numbers if not present
    if (cleaned.length === 10 && cleaned.startsWith("0")) {
      return "+84" + cleaned.substring(1);
    }

    if (cleaned.length === 9) {
      return "+84" + cleaned;
    }

    return cleaned || null;
  }

  /**
   * Parse date from various formats
   */
  private parseDate(dateString?: string): string | null {
    if (!dateString) return null;

    try {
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
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate phone format
   */
  private isValidPhone(phone: string): boolean {
    // Accept Vietnamese phone numbers (10 digits starting with 0, or 9 digits, or international format)
    const phoneRegex = /^(\+84|84|0)?[0-9]{9,10}$/;
    const cleaned = phone.replace(/\D/g, "");
    return phoneRegex.test(cleaned);
  }

  /**
   * Validate date format
   */
  private isValidDate(dateString: string): boolean {
    return this.parseDate(dateString) !== null;
  }

  /**
   * Generate import summary
   */
  private generateSummary(
    total: number,
    success: number,
    failed: number,
    skipped: number,
  ): string {
    const lines = [
      `Tổng số: ${total} nhân viên`,
      `✅ Thành công: ${success}`,
      `❌ Thất bại: ${failed}`,
      `⚠️  Bỏ qua (đã tồn tại): ${skipped}`,
    ];

    return lines.join("\n");
  }

  /**
   * Parse CSV file
   */
  async parseCSV(file: File): Promise<EmployeeData[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const csv = e.target?.result as string;
          const lines = csv.split("\n").filter((line) => line.trim());

          if (lines.length === 0) {
            reject(new Error("File CSV rỗng"));
            return;
          }

          // Parse header
          const headers = lines[0]
            .split(",")
            .map((h) => h.trim().replace(/"/g, ""));

          // Parse data rows
          const data = lines.slice(1).map((line) => {
            const values = line
              .split(",")
              .map((v) => v.trim().replace(/"/g, ""));
            const row: any = {};

            headers.forEach((header, index) => {
              const normalizedHeader = this.normalizeHeader(header);
              row[normalizedHeader] = values[index] || "";
            });

            return row;
          });

          resolve(data);
        } catch (error: any) {
          reject(new Error(`Lỗi parse CSV: ${error.message}`));
        }
      };

      reader.onerror = () => reject(new Error("Không thể đọc file"));
      reader.readAsText(file);
    });
  }

  /**
   * Normalize CSV headers to match EmployeeData interface
   */
  private normalizeHeader(header: string): string {
    const headerMap: { [key: string]: string } = {
      // Vietnamese headers
      stt: "row_number",
      "mã nv": "employee_code",
      "mã nhân viên": "employee_code",
      tên: "full_name",
      "họ tên": "full_name",
      email: "email",
      "điện thoại": "phone",
      sđt: "phone",
      "liên hệ": "phone",
      "vị trí": "position",
      "chức vụ": "position",
      "bộ phận": "department",
      "phòng ban": "department",
      team: "team",
      nhóm: "team",
      "quản lý": "manager_name",
      "người quản lý": "manager_name",
      "địa điểm": "office_location",
      "văn phòng": "office_location",
      "ngày vào": "hire_date",
      "ngày tuyển dụng": "hire_date",
      "trạng thái": "employment_status",

      // English headers
      name: "full_name",
      "full name": "full_name",
      phone: "phone",
      position: "position",
      department: "department",
      dept: "department",
      manager: "manager_name",
      location: "office_location",
      "hire date": "hire_date",
      status: "employment_status",
    };

    const normalized = header.toLowerCase().trim();
    return headerMap[normalized] || header;
  }
}
