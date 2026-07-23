/**
 * Employee UPSERT Service
 * Purpose: Handle employee CSV import with automatic UPDATE on conflict (no more 409 errors)
 * Uses: Database function upsert_employee_bulk() for bulk insert/update operations
 */

import { supabase } from "@/integrations/supabase/client";
import { BaseService, ServiceResult } from "./core/BaseService";

export interface EmployeeImportData {
  email: string;
  full_name: string;
  phone?: string;
  employee_code?: string;
  position?: string;
  department?: string;
  team?: string;
  office_location?: string;
  hire_date?: string;
  employment_status?: string;
}

export interface UpsertResult {
  result_id: string;
  result_email: string;
  result_full_name: string;
  result_action: "inserted" | "updated";
}

export interface EmployeeImportResult {
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  errorCount: number;
  errors: Array<{ row: number; message: string }>;
  details: UpsertResult[];
}

class EmployeeUpsertService extends BaseService {
  constructor() {
    super("EmployeeUpsertService");
  }

  /**
   * Import employees using UPSERT (insert new or update existing)
   * @param employees - Array of employee data from CSV
   * @returns ServiceResult with import statistics
   */
  async importEmployees(
    employees: EmployeeImportData[],
  ): Promise<ServiceResult<EmployeeImportResult>> {
    return this.execute(
      async () => {
        // Validate required fields
        const errors: Array<{ row: number; message: string }> = [];

        employees.forEach((emp, index) => {
          if (!emp.email || !emp.full_name) {
            errors.push({
              row: index + 2, // +2 for header row + 1-based indexing
              message: "Missing required fields: email or full_name",
            });
          }
        });

        if (errors.length > 0) {
          return {
            totalRows: employees.length,
            insertedCount: 0,
            updatedCount: 0,
            errorCount: errors.length,
            errors,
            details: [],
          };
        }

        // Process in chunks of 100 to avoid timeout
        const chunkSize = 100;
        let insertedCount = 0;
        let updatedCount = 0;
        const allDetails: UpsertResult[] = [];
        const importErrors: Array<{ row: number; message: string }> = [];

        for (let i = 0; i < employees.length; i += chunkSize) {
          const chunk = employees.slice(i, i + chunkSize);

          try {
            // Call database upsert function
            const { data, error } = await supabase.rpc("upsert_employee_bulk", {
              employee_data: chunk as any,
            });

            if (error) {
              this.logger.error("Chunk upsert failed", {
                error,
                chunkIndex: i,
              });
              chunk.forEach((_, idx) => {
                importErrors.push({
                  row: i + idx + 2,
                  message: error.message,
                });
              });
              continue;
            }

            // Process results
            if (data && Array.isArray(data)) {
              data.forEach((result: UpsertResult) => {
                if (result.result_action === "inserted") {
                  insertedCount++;
                } else if (result.result_action === "updated") {
                  updatedCount++;
                }
                allDetails.push(result);
              });
            }

            this.logger.info("Chunk processed successfully", {
              chunkStart: i,
              chunkSize: chunk.length,
              inserted: data?.filter(
                (r: UpsertResult) => r.result_action === "inserted",
              ).length,
              updated: data?.filter(
                (r: UpsertResult) => r.result_action === "updated",
              ).length,
            });
          } catch (error) {
            this.logger.error("Unexpected error in chunk processing", {
              error,
              chunkIndex: i,
            });
            chunk.forEach((_, idx) => {
              importErrors.push({
                row: i + idx + 2,
                message:
                  error instanceof Error ? error.message : "Unknown error",
              });
            });
          }
        }

        const result: EmployeeImportResult = {
          totalRows: employees.length,
          insertedCount,
          updatedCount,
          errorCount: importErrors.length,
          errors: importErrors,
          details: allDetails,
        };

        this.logger.info("Employee import completed", {
          total: result.totalRows,
          inserted: result.insertedCount,
          updated: result.updatedCount,
          errors: result.errorCount,
        });

        return result;
      },
      "importEmployees",
      { employeeCount: employees.length },
    );
  }

  /**
   * Validate employee data before import
   * @param employees - Array of employee data
   * @returns Array of validation errors
   */
  validateEmployees(
    employees: EmployeeImportData[],
  ): Array<{ row: number; message: string }> {
    const errors: Array<{ row: number; message: string }> = [];

    employees.forEach((emp, index) => {
      const rowNum = index + 2; // +2 for header row + 1-based

      // Required fields
      if (!emp.email || emp.email.trim() === "") {
        errors.push({ row: rowNum, message: "Email is required" });
      }
      if (!emp.full_name || emp.full_name.trim() === "") {
        errors.push({ row: rowNum, message: "Full name is required" });
      }

      // Email format validation
      if (emp.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emp.email)) {
        errors.push({ row: rowNum, message: "Invalid email format" });
      }

      // Employment status validation
      if (emp.employment_status) {
        const validStatuses = ["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"];
        const upperStatus = emp.employment_status.toUpperCase();
        if (!validStatuses.includes(upperStatus)) {
          errors.push({
            row: rowNum,
            message: `Invalid employment_status. Must be one of: ${validStatuses.join(", ")}`,
          });
        }
      }

      // Date format validation
      if (emp.hire_date && !/^\d{4}-\d{2}-\d{2}$/.test(emp.hire_date)) {
        errors.push({
          row: rowNum,
          message: "hire_date must be in YYYY-MM-DD format",
        });
      }
    });

    return errors;
  }
}

// Export singleton instance
export const employeeUpsertService = new EmployeeUpsertService();
