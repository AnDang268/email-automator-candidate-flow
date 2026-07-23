/**
 * Contract Import Service
 * Handles importing contracts from Google Sheets CSV data
 */

import { supabase } from "@/integrations/supabase/client";
import {
  parseCSVToContracts,
  TransformedContract,
} from "@/utils/contractDataTransform";

export class ContractImportService {
  /**
   * Import contracts from CSV content
   */
  static async importFromCSV(csvContent: string): Promise<{
    success: boolean;
    imported: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let imported = 0;

    try {
      // Parse CSV to contract objects
      const contracts = parseCSVToContracts(csvContent);

      console.log("Parsed contracts:", contracts.length);

      if (contracts.length === 0) {
        return {
          success: false,
          imported: 0,
          errors: ["No valid contracts found in CSV data"],
        };
      }

      // Import each contract
      for (const contract of contracts) {
        try {
          const { error } = await supabase.from("contracts").insert([contract]);

          if (error) {
            errors.push(
              `Failed to import contract ${contract.contract_number}: ${error.message}`,
            );
          } else {
            imported++;
            console.log("Imported contract:", contract.contract_number);
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          errors.push(
            `Error importing contract ${contract.contract_number}: ${errorMessage}`,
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
   * Clear all existing contracts (for reimport)
   */
  static async clearAllContracts(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const { error } = await supabase
        .from("contracts")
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
    byStatus: Record<string, number>;
    byType: Record<string, number>;
    expiringWithin30Days: number;
  }> {
    try {
      const { data: contracts, error } = await supabase
        .from("contracts")
        .select("status, contract_type, end_date");

      if (error) {
        throw error;
      }

      const stats = {
        total: contracts?.length || 0,
        byStatus: {} as Record<string, number>,
        byType: {} as Record<string, number>,
        expiringWithin30Days: 0,
      };

      if (contracts) {
        // Count by status
        contracts.forEach((contract) => {
          stats.byStatus[contract.status] =
            (stats.byStatus[contract.status] || 0) + 1;
          stats.byType[contract.contract_type] =
            (stats.byType[contract.contract_type] || 0) + 1;

          // Check expiring within 30 days
          if (contract.end_date) {
            const endDate = new Date(contract.end_date);
            const thirtyDaysFromNow = new Date();
            thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

            if (endDate <= thirtyDaysFromNow && endDate >= new Date()) {
              stats.expiringWithin30Days++;
            }
          }
        });
      }

      return stats;
    } catch (error) {
      console.error("Error getting import stats:", error);
      return {
        total: 0,
        byStatus: {},
        byType: {},
        expiringWithin30Days: 0,
      };
    }
  }
}
