/**
 * User Resource Import Service
 * Handles importing user resources from Google Sheets CSV data
 */

import { supabase } from "@/integrations/supabase/client";
import {
  parseCSVToUserResources,
  generateHandoverForm,
} from "@/utils/userResourceTransform";

export class UserResourceImportService {
  /**
   * Import user resources from CSV content
   */
  static async importFromCSV(csvContent: string): Promise<{
    success: boolean;
    imported: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let imported = 0;

    try {
      // Parse CSV to user resource objects
      const resources = parseCSVToUserResources(csvContent);

      console.log("Parsed user resources:", resources.length);

      if (resources.length === 0) {
        return {
          success: false,
          imported: 0,
          errors: ["No valid user resources found in CSV data"],
        };
      }

      // Import each resource
      for (const resource of resources) {
        try {
          const { error } = await supabase
            .from("user_resources")
            .insert([resource]);

          if (error) {
            errors.push(
              `Failed to import resource for ${resource.details?.employee_name || "unknown"}: ${error.message}`,
            );
          } else {
            imported++;
            console.log(
              "Imported user resource:",
              resource.employee_id,
              resource.resource_name,
            );
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          errors.push(
            `Error importing resource for ${resource.details?.employee_name || "unknown"}: ${errorMessage}`,
          );
        }
      }

      return {
        success: imported > 0,
        imported,
        errors,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      return {
        success: false,
        imported: 0,
        errors: [`Failed to parse CSV: ${errorMessage}`],
      };
    }
  }

  /**
   * Clear all existing user resources (for reimport)
   */
  static async clearAllUserResources(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const { error } = await supabase
        .from("user_resources")
        .delete()
        .gte("id", "00000000-0000-0000-0000-000000000000"); // Delete all

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Get import statistics
   */
  static async getImportStats(): Promise<{
    total: number;
    byDepartment: Record<string, number>;
    byResourceType: Record<string, number>;
    byStatus: Record<string, number>;
    expiringWithin30Days: number;
    pendingHandover: number;
    totalMonthlyCost: number;
  }> {
    try {
      const { data: resources, error } = await supabase
        .from("user_resources")
        .select(
          "department, resource_type, status, expiry_date, handover_status, monthly_cost",
        );

      if (error) {
        throw error;
      }

      const stats = {
        total: resources?.length || 0,
        byDepartment: {} as Record<string, number>,
        byResourceType: {} as Record<string, number>,
        byStatus: {} as Record<string, number>,
        expiringWithin30Days: 0,
        pendingHandover: 0,
        totalMonthlyCost: 0,
      };

      if (resources) {
        // Count by various categories
        resources.forEach((resource) => {
          // By department
          stats.byDepartment[resource.department] =
            (stats.byDepartment[resource.department] || 0) + 1;

          // By resource type
          stats.byResourceType[resource.resource_type] =
            (stats.byResourceType[resource.resource_type] || 0) + 1;

          // By status
          stats.byStatus[resource.status] =
            (stats.byStatus[resource.status] || 0) + 1;

          // Check expiring within 30 days
          if (resource.expiry_date && resource.status === "ACTIVE") {
            const endDate = new Date(resource.expiry_date);
            const thirtyDaysFromNow = new Date();
            thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

            if (endDate <= thirtyDaysFromNow && endDate >= new Date()) {
              stats.expiringWithin30Days++;
            }
          }

          // Check pending handover
          if (resource.handover_status === "IN_PROGRESS") {
            stats.pendingHandover++;
          }

          // Calculate total monthly cost
          if (resource.monthly_cost && resource.status === "ACTIVE") {
            stats.totalMonthlyCost += resource.monthly_cost;
          }
        });
      }

      return stats;
    } catch (error) {
      console.error("Error getting import stats:", error);
      return {
        total: 0,
        byDepartment: {},
        byResourceType: {},
        byStatus: {},
        expiringWithin30Days: 0,
        pendingHandover: 0,
        totalMonthlyCost: 0,
      };
    }
  }

  /**
   * Generate and print handover form for a resource
   */
  static printHandoverForm(resource: any): void {
    const printWindow = window.open("", "_blank", "width=800,height=600");
    if (!printWindow) {
      alert("Không thể mở cửa sổ in. Vui lòng kiểm tra popup blocker.");
      return;
    }

    const formContent = generateHandoverForm(resource);
    printWindow.document.write(formContent);
    printWindow.document.close();

    // Auto print after content loads
    printWindow.onload = () => {
      printWindow.print();
    };
  }

  /**
   * Export user resources to CSV
   */
  static async exportToCSV(): Promise<string> {
    try {
      const { data: resources, error } = await supabase
        .from("user_resources")
        .select("*")
        .order("allocated_date", { ascending: false });

      if (error) throw error;

      if (!resources || resources.length === 0) {
        return "No data available";
      }

      // Create CSV header
      const headers = [
        "employee_id",
        "employee_name",
        "department",
        "position",
        "manager_name",
        "resource_type",
        "resource_name",
        "username",
        "email_assigned",
        "device_serial",
        "license_key",
        "allocated_date",
        "expiry_date",
        "status",
        "monthly_cost",
        "annual_cost",
        "handover_status",
        "handover_to_employee_name",
        "handover_date",
        "it_support_contact",
        "notes",
      ];

      let csvContent = headers.join(",") + "\n";

      // Add data rows
      resources.forEach((resource) => {
        const row = headers.map((header) => {
          let value = resource[header] || "";

          // Format dates
          if ((header.includes("date") || header.includes("_date")) && value) {
            try {
              value = new Date(value).toLocaleDateString("vi-VN");
            } catch (e) {
              // Keep original value if date parsing fails
            }
          }

          // Escape quotes and wrap in quotes if contains comma
          if (
            typeof value === "string" &&
            (value.includes(",") || value.includes('"') || value.includes("\n"))
          ) {
            value = '"' + value.replace(/"/g, '""') + '"';
          }

          return value;
        });

        csvContent += row.join(",") + "\n";
      });

      return csvContent;
    } catch (error) {
      console.error("Error exporting to CSV:", error);
      throw new Error("Không thể export dữ liệu");
    }
  }

  /**
   * Download CSV file
   */
  static async downloadCSV(): Promise<void> {
    try {
      const csvContent = await this.exportToCSV();
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");

      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `user-resources-${new Date().toISOString().split("T")[0]}.csv`,
      );
      link.style.visibility = "hidden";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error downloading CSV:", error);
      alert("Có lỗi xảy ra khi tải file CSV");
    }
  }

  /**
   * Create sample CSV template for import
   */
  static createSampleCSV(): string {
    const headers = [
      "employee_id",
      "employee_name",
      "department",
      "position",
      "manager_name",
      "resource_type",
      "resource_name",
      "username",
      "email_assigned",
      "device_serial",
      "license_key",
      "allocated_date",
      "expiry_date",
      "status",
      "monthly_cost",
      "annual_cost",
      "handover_status",
      "handover_to_employee_name",
      "handover_date",
      "it_support_contact",
      "notes",
    ];

    const sampleData = [
      [
        "A001",
        "Nguyễn Văn A",
        "IT",
        "Developer",
        "Trần Văn B",
        "SOFTWARE_LICENSE",
        "Adobe Creative Suite",
        "nguyenvana",
        "nguyenvana@company.com",
        "",
        "ADBE-1234-5678",
        "01/01/2024",
        "31/12/2024",
        "ACTIVE",
        "500000",
        "6000000",
        "NOT_STARTED",
        "",
        "",
        "it.support@company.com",
        "License for design work",
      ],
      [
        "A002",
        "Lê Thị B",
        "Marketing",
        "Marketing Manager",
        "Phạm Văn C",
        "EMAIL_ACCOUNT",
        "Office 365 Business",
        "lethib",
        "lethib@company.com",
        "",
        "",
        "15/02/2024",
        "15/02/2025",
        "ACTIVE",
        "200000",
        "2400000",
        "NOT_STARTED",
        "",
        "",
        "it.support@company.com",
        "Email and Office suite",
      ],
    ];

    let csvContent = headers.join(",") + "\n";
    sampleData.forEach((row) => {
      csvContent += row.join(",") + "\n";
    });

    return csvContent;
  }

  /**
   * Download sample CSV template
   */
  static downloadSampleCSV(): void {
    const csvContent = this.createSampleCSV();
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");

    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "user-resources-template.csv");
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
