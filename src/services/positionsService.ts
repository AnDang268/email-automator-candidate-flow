/**
 * 🏢 POSITIONS SERVICE - Quản lý vị trí tuyển dụng
 *
 * Tuân thủ BaseService pattern và code conventions
 */

import { BaseService } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./core/interfaces";
import { companyInfoService } from "./companyInfoService";

// Types for positions (simplified since Database import is not available)
type Position = any; // We'll use 'any' for now as Database type is not available
type PositionInsert = any;
type PositionUpdate = any;

// Simplified types cho UI
export interface PositionOption {
  id: string;
  position_code: string;
  position_name: string;
  department_name?: string;
  status: string;
  priority: number;
  name?: string; // Alias for position_name to support existing code
}

export interface PositionEmailData {
  position: Position;
  hr_manager_name: string;
  hr_manager_title: string;
  hr_manager_email: string;
  interviewer_name?: string;
  interviewer_email?: string;
  company_name: string;
  company_email: string;
  company_phone: string;
  company_logo_url?: string;
}

/**
 * Positions Service - Extends BaseService
 */
export class PositionsService extends BaseService {
  constructor() {
    super("PositionsService");
  }

  /**
   * Lấy danh sách positions active cho dropdown
   */
  async getActivePositions(): Promise<ServiceResult<PositionOption[]>> {
    return this.execute(async () => {
      // Direct query from positions table
      const { data, error } = await supabase
        .from("positions")
        .select(
          `
            id,
            position_code,
            position_name,
            status,
            priority
            `,
        )
        .in("status", ["active", "paused"])
        .order("priority", { ascending: false })
        .order("position_name");

      if (error) throw error;

      // Transform to expected format
      return (data || []).map((pos) => ({
        id: pos.id,
        position_code: pos.position_code,
        position_name: pos.position_name,
        name: pos.position_name, // Alias for existing code compatibility
        department_name: "General", // Default since we don't have departments table yet
        status: pos.status,
        priority: pos.priority,
      }));
    }, "getActivePositions");
  }

  /**
   * Lấy position chi tiết theo code
   */
  async getPositionByCode(
    positionCode: string,
  ): Promise<ServiceResult<Position | null>> {
    this.validateRequired({ positionCode }, ["positionCode"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("v_positions_complete")
          .select("*")
          .eq("position_code", positionCode)
          .maybeSingle();

        if (error) throw error;

        return data;
      },
      "getPositionByCode",
      { positionCode },
    );
  }

  /**
   * Lấy position chi tiết theo ID
   */
  async getPositionById(
    positionId: string,
  ): Promise<ServiceResult<Position | null>> {
    this.validateRequired({ positionId }, ["positionId"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("v_positions_complete")
          .select("*")
          .eq("id", positionId)
          .maybeSingle();

        if (error) throw error;

        return data;
      },
      "getPositionById",
      { positionId },
    );
  }

  /**
   * Tìm kiếm positions
   */
  async searchPositions(
    query: string,
  ): Promise<ServiceResult<PositionOption[]>> {
    this.validateRequired({ query }, ["query"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("v_positions_active")
          .select(
            "id, position_code, position_name, department_name, status, priority",
          )
          .or(
            `position_name.ilike.%${query}%, position_code.ilike.%${query}%, department_name.ilike.%${query}%`,
          )
          .order("priority", { ascending: false })
          .order("position_name")
          .limit(20);

        if (error) throw error;

        return data || [];
      },
      "searchPositions",
      { query },
    );
  }

  /**
   * Lấy đầy đủ thông tin cho email template
   */
  async getEmailData(
    positionCode: string,
  ): Promise<ServiceResult<PositionEmailData>> {
    this.validateRequired({ positionCode }, ["positionCode"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("v_positions_complete")
          .select("*")
          .eq("position_code", positionCode)
          .single();

        if (error) throw error;

        // Get dynamic company variables from database
        const companyResult = await companyInfoService.getEmailVariables();
        const companyVars =
          companyResult.success && companyResult.data
            ? companyResult.data
            : {
                companyName: "",
                contactPerson: "Trần Thúy Ngọc",
                contactPhone: "(028) 3751 9135",
                companyEmail: "nhansu@kienthanhtin.com",
                hrManagerName: "Trần Thúy Ngọc",
                hrManagerTitle: "Trưởng bộ phận Hành chính – Nhân sự",
              };

        // Transform to email data format with dynamic data
        const emailData: PositionEmailData = {
          position: data,
          hr_manager_name: data.hr_manager_name || companyVars.hrManagerName,
          hr_manager_title: data.hr_manager_title || companyVars.hrManagerTitle,
          hr_manager_email: data.hr_manager_email || companyVars.companyEmail,
          interviewer_name: data.interviewer_name,
          interviewer_email: data.interviewer_email,
          company_name: data.company_name || companyVars.companyName,
          company_email: data.company_email || companyVars.companyEmail,
          company_phone: data.company_phone || companyVars.contactPhone,
          company_logo_url: data.company_logo_url,
        };

        return emailData;
      },
      "getEmailData",
      { positionCode },
    );
  }

  /**
   * Tạo position mới (Admin only)
   */
  async createPosition(
    positionData: PositionInsert,
  ): Promise<ServiceResult<Position>> {
    this.validateRequired(positionData, [
      "position_code",
      "position_name",
      "department_id",
    ]);

    const sanitizedData = this.sanitizeInput(positionData);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("positions")
          .insert([sanitizedData])
          .select()
          .single();

        if (error) {
          // If table doesn't exist, provide a helpful error message
          if (error.code === "42P01") {
            throw new Error(
              "Positions table does not exist. Please contact administrator to create the positions table.",
            );
          }
          throw error;
        }

        return data;
      },
      "createPosition",
      { position_code: sanitizedData.position_code },
    );
  }

  /**
   * Cập nhật position
   */
  async updatePosition(
    positionId: string,
    positionData: PositionUpdate,
  ): Promise<ServiceResult<Position>> {
    this.validateRequired({ positionId }, ["positionId"]);

    const sanitizedData = this.sanitizeInput(positionData);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("positions")
          .update(sanitizedData)
          .eq("id", positionId)
          .select()
          .single();

        if (error) {
          // If table doesn't exist, provide a helpful error message
          if (error.code === "42P01") {
            throw new Error(
              "Positions table does not exist. Please contact administrator to create the positions table.",
            );
          }
          throw error;
        }

        return data;
      },
      "updatePosition",
      { positionId },
    );
  }

  /**
   * Xóa position (soft delete)
   */
  async deletePosition(positionId: string): Promise<ServiceResult<boolean>> {
    this.validateRequired({ positionId }, ["positionId"]);

    return this.execute(
      async () => {
        const { error } = await supabase
          .from("positions")
          .update({ status: "deleted" })
          .eq("id", positionId);

        if (error) throw error;

        return true;
      },
      "deletePosition",
      { positionId },
    );
  }

  /**
   * Lấy positions theo department
   */
  async getPositionsByDepartment(
    departmentId: number,
  ): Promise<ServiceResult<PositionOption[]>> {
    this.validateRequired({ departmentId }, ["departmentId"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("v_positions_active")
          .select(
            "id, position_code, position_name, department_name, status, priority",
          )
          .eq("department_id", departmentId)
          .order("priority", { ascending: false })
          .order("position_name");

        if (error) throw error;

        return data || [];
      },
      "getPositionsByDepartment",
      { departmentId },
    );
  }

  /**
   * Lấy tất cả positions với pagination (Admin)
   */
  async getAllPositions(params?: {
    page?: number;
    limit?: number;
    status?: string;
    department_id?: number;
  }): Promise<
    ServiceResult<{
      data: Position[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>
  > {
    const pagination = this.normalizePagination(params);

    return this.execute(
      async () => {
        let query = supabase.from("positions").select("*", { count: "exact" });

        // Filters
        if (params?.status) {
          query = query.eq("status", params.status);
        }
        if (params?.department_id) {
          query = query.eq("department_id", params.department_id);
        }

        // Pagination
        query = query
          .order("priority", { ascending: false })
          .order("created_at", { ascending: false })
          .range(pagination.offset, pagination.offset + pagination.limit - 1);

        const { data, error, count } = await query;

        if (error) throw error;

        return {
          data: data || [],
          pagination: {
            page: pagination.page,
            limit: pagination.limit,
            total: count || 0,
            pages: Math.ceil((count || 0) / pagination.limit),
          },
        };
      },
      "getAllPositions",
      params,
    );
  }

  /**
   * Bulk delete positions (soft delete)
   */
  async bulkDeletePositions(positionIds: string[]): Promise<
    ServiceResult<{
      successful: number;
      failed: number;
      errors: string[];
    }>
  > {
    if (!positionIds || positionIds.length === 0) {
      throw new Error("No position IDs provided");
    }

    return this.execute(
      async () => {
        const results = {
          successful: 0,
          failed: 0,
          errors: [] as string[],
        };

        // Process in batches to avoid overwhelming the database
        const batchSize = 50;
        for (let i = 0; i < positionIds.length; i += batchSize) {
          const batch = positionIds.slice(i, i + batchSize);

          try {
            const { error } = await supabase
              .from("positions")
              .update({ status: "deleted" })
              .in("id", batch);

            if (error) {
              results.failed += batch.length;
              results.errors.push(
                `Batch ${i / batchSize + 1}: ${error.message}`,
              );
            } else {
              results.successful += batch.length;
            }
          } catch (error) {
            results.failed += batch.length;
            results.errors.push(
              `Batch ${i / batchSize + 1}: ${error instanceof Error ? error.message : "Unknown error"}`,
            );
          }
        }

        return results;
      },
      "bulkDeletePositions",
      { positionIds: positionIds.length },
    );
  }

  /**
   * Bulk update position status
   */
  async bulkUpdatePositionStatus(
    positionIds: string[],
    status: string,
  ): Promise<
    ServiceResult<{
      successful: number;
      failed: number;
      errors: string[];
    }>
  > {
    if (!positionIds || positionIds.length === 0) {
      throw new Error("No position IDs provided");
    }

    this.validateRequired({ status }, ["status"]);

    return this.execute(
      async () => {
        const results = {
          successful: 0,
          failed: 0,
          errors: [] as string[],
        };

        // Process in batches to avoid overwhelming the database
        const batchSize = 50;
        for (let i = 0; i < positionIds.length; i += batchSize) {
          const batch = positionIds.slice(i, i + batchSize);

          try {
            const { error } = await supabase
              .from("positions")
              .update({ status })
              .in("id", batch);

            if (error) {
              results.failed += batch.length;
              results.errors.push(
                `Batch ${i / batchSize + 1}: ${error.message}`,
              );
            } else {
              results.successful += batch.length;
            }
          } catch (error) {
            results.failed += batch.length;
            results.errors.push(
              `Batch ${i / batchSize + 1}: ${error instanceof Error ? error.message : "Unknown error"}`,
            );
          }
        }

        return results;
      },
      "bulkUpdatePositionStatus",
      { positionIds: positionIds.length, status },
    );
  }
}

// Export singleton instance following project pattern
export const positionsService = new PositionsService();
export default positionsService;
