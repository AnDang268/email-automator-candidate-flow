/**
 * 👥 CANDIDATE SERVICE V2 - REFACTORED
 *
 * Modern, maintainable candidate management service
 * Following enterprise patterns and best practices
 */

import { supabase } from "@/integrations/supabase/client";
import { BaseService } from "../core/BaseService";
import type {
  ICandidateService,
  CandidateRow,
  CandidateInsert,
  CandidateUpdate,
  ServiceResult,
  PaginationParams,
  FilterParams,
} from "../core/interfaces";
import { ErrorType, ErrorHandler } from "@/utils/errorHandler";

export class CandidateServiceV2
  extends BaseService
  implements ICandidateService
{
  constructor() {
    super("CandidateServiceV2");
  }

  async getById(id: string): Promise<ServiceResult<CandidateRow>> {
    this.validateRequired({ id }, ["id"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("candidates")
          .select("*")
          .eq("id", id)
          .single();

        if (error) {
          throw ErrorHandler.createError(
            error.code === "PGRST116"
              ? ErrorType.NOT_FOUND
              : ErrorType.INTERNAL,
            error.message,
            { originalError: error },
          );
        }

        return data;
      },
      "getById",
      { candidateId: id },
    );
  }

  async getAll(
    params?: PaginationParams & FilterParams,
  ): Promise<ServiceResult<CandidateRow[]>> {
    return this.execute(
      async () => {
        const pagination = this.normalizePagination(params);
        const sorting = this.normalizeSorting(params);

        let query = supabase.from("candidates").select("*", { count: "exact" });

        // Apply filters
        if (params?.search) {
          query = query.or(
            `full_name.ilike.%${params.search}%,email.ilike.%${params.search}%`,
          );
        }

        if (params?.status) {
          // Note: status is in applications table, need to join
          query = query
            .select("*, applications!inner(status)")
            .eq("applications.status", params.status);
        }

        if (params?.dateFrom) {
          query = query.gte("created_at", params.dateFrom);
        }

        if (params?.dateTo) {
          query = query.lte("created_at", params.dateTo);
        }

        // Apply sorting and pagination
        const { data, error, count } = await query
          .order(sorting.sortBy, { ascending: sorting.sortOrder === "asc" })
          .range(pagination.offset, pagination.offset + pagination.limit - 1);

        if (error) {
          throw ErrorHandler.createError(ErrorType.INTERNAL, error.message, {
            originalError: error,
          });
        }

        this.logMetrics("getAll", {
          totalRecords: count,
          returnedRecords: data?.length || 0,
          filters: params,
          pagination,
        });

        return data || [];
      },
      "getAll",
      { params },
    );
  }

  async search(query: string): Promise<ServiceResult<CandidateRow[]>> {
    this.validateRequired({ query }, ["query"]);

    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("candidates")
          .select("*")
          .or(
            `full_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`,
          )
          .limit(50);

        if (error) {
          throw ErrorHandler.createError(ErrorType.INTERNAL, error.message, {
            originalError: error,
          });
        }

        return data || [];
      },
      "search",
      { searchQuery: query },
    );
  }

  async create(data: CandidateInsert): Promise<ServiceResult<CandidateRow>> {
    this.validateRequired(data, ["full_name", "email"]);
    const sanitizedData = this.sanitizeInput(data);

    return this.execute(
      async () => {
        // Check for duplicate email
        const { data: existing } = await supabase
          .from("candidates")
          .select("id")
          .eq("email", sanitizedData.email)
          .single();

        if (existing) {
          throw ErrorHandler.createError(
            ErrorType.VALIDATION,
            "Email address already exists",
            { email: sanitizedData.email },
          );
        }

        const { data: newCandidate, error } = await supabase
          .from("candidates")
          .insert(sanitizedData)
          .select()
          .single();

        if (error) {
          throw ErrorHandler.createError(ErrorType.INTERNAL, error.message, {
            originalError: error,
          });
        }

        this.logMetrics("create", { candidateId: newCandidate.id });
        return newCandidate;
      },
      "create",
      { candidateData: { ...sanitizedData, email: "***masked***" } },
    );
  }

  async update(
    id: string,
    data: CandidateUpdate,
  ): Promise<ServiceResult<CandidateRow>> {
    this.validateRequired({ id }, ["id"]);
    const sanitizedData = this.sanitizeInput(data);

    return this.execute(
      async () => {
        // Check if candidate exists
        const { data: existing } = await supabase
          .from("candidates")
          .select("id")
          .eq("id", id)
          .single();

        if (!existing) {
          throw ErrorHandler.createError(
            ErrorType.NOT_FOUND,
            "Candidate not found",
            { candidateId: id },
          );
        }

        // Check for duplicate email if email is being updated
        if (sanitizedData.email) {
          const { data: emailExists } = await supabase
            .from("candidates")
            .select("id")
            .eq("email", sanitizedData.email)
            .neq("id", id)
            .single();

          if (emailExists) {
            throw ErrorHandler.createError(
              ErrorType.VALIDATION,
              "Email address already exists",
              { email: sanitizedData.email },
            );
          }
        }

        const { data: updatedCandidate, error } = await supabase
          .from("candidates")
          .update({
            ...sanitizedData,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
          .select()
          .single();

        if (error) {
          throw ErrorHandler.createError(ErrorType.INTERNAL, error.message, {
            originalError: error,
          });
        }

        this.logMetrics("update", { candidateId: id });
        return updatedCandidate;
      },
      "update",
      {
        candidateId: id,
        updateData: {
          ...sanitizedData,
          email: sanitizedData.email ? "***masked***" : undefined,
        },
      },
    );
  }

  async delete(id: string): Promise<ServiceResult<void>> {
    this.validateRequired({ id }, ["id"]);

    return this.execute(
      async () => {
        const { error } = await supabase
          .from("candidates")
          .delete()
          .eq("id", id);

        if (error) {
          throw ErrorHandler.createError(ErrorType.INTERNAL, error.message, {
            originalError: error,
          });
        }

        this.logMetrics("delete", { candidateId: id });
      },
      "delete",
      { candidateId: id },
    );
  }

  async createBatch(
    candidates: CandidateInsert[],
  ): Promise<ServiceResult<CandidateRow[]>> {
    if (!candidates || candidates.length === 0) {
      throw ErrorHandler.createError(
        ErrorType.VALIDATION,
        "No candidates provided for batch creation",
      );
    }

    if (candidates.length > 100) {
      throw ErrorHandler.createError(
        ErrorType.VALIDATION,
        "Batch size too large. Maximum 100 candidates per batch.",
      );
    }

    return this.execute(
      async () => {
        // Validate all candidates
        candidates.forEach((candidate, index) => {
          try {
            this.validateRequired(candidate, ["full_name", "email"]);
          } catch (error) {
            throw ErrorHandler.createError(
              ErrorType.VALIDATION,
              `Validation failed for candidate at index ${index}: ${error.message}`,
            );
          }
        });

        const sanitizedCandidates = candidates.map((candidate) =>
          this.sanitizeInput(candidate),
        );

        // Check for duplicate emails within batch
        const emails = sanitizedCandidates.map((c) => c.email);
        const uniqueEmails = new Set(emails);
        if (emails.length !== uniqueEmails.size) {
          throw ErrorHandler.createError(
            ErrorType.VALIDATION,
            "Duplicate emails found within batch",
          );
        }

        // Check for existing emails in database
        const { data: existingCandidates } = await supabase
          .from("candidates")
          .select("email")
          .in("email", emails);

        if (existingCandidates && existingCandidates.length > 0) {
          const existingEmails = existingCandidates.map((c) => c.email);
          throw ErrorHandler.createError(
            ErrorType.VALIDATION,
            `Existing emails found: ${existingEmails.join(", ")}`,
          );
        }

        const { data, error } = await supabase
          .from("candidates")
          .insert(sanitizedCandidates)
          .select();

        if (error) {
          throw ErrorHandler.createError(ErrorType.INTERNAL, error.message, {
            originalError: error,
          });
        }

        this.logMetrics("createBatch", {
          candidatesCreated: data.length,
          batchSize: candidates.length,
        });

        return data;
      },
      "createBatch",
      { batchSize: candidates.length },
    );
  }

  async updateBatch(
    updates: Array<{ id: string; data: CandidateUpdate }>,
  ): Promise<ServiceResult<CandidateRow[]>> {
    if (!updates || updates.length === 0) {
      throw ErrorHandler.createError(
        ErrorType.VALIDATION,
        "No updates provided for batch operation",
      );
    }

    if (updates.length > 50) {
      throw ErrorHandler.createError(
        ErrorType.VALIDATION,
        "Batch size too large. Maximum 50 updates per batch.",
      );
    }

    return this.execute(
      async () => {
        // Validate all updates
        updates.forEach((update, index) => {
          try {
            this.validateRequired(update, ["id"]);
          } catch (error) {
            throw ErrorHandler.createError(
              ErrorType.VALIDATION,
              `Validation failed for update at index ${index}: ${error.message}`,
            );
          }
        });

        const results: CandidateRow[] = [];
        const errors: string[] = [];

        // Process updates sequentially to avoid conflicts
        for (const update of updates) {
          try {
            const result = await this.update(update.id, update.data);
            if (result.success && result.data) {
              results.push(result.data);
            } else {
              errors.push(
                `Failed to update candidate ${update.id}: ${result.error}`,
              );
            }
          } catch (error) {
            errors.push(
              `Failed to update candidate ${update.id}: ${error.message}`,
            );
          }
        }

        if (errors.length > 0) {
          throw ErrorHandler.createError(
            ErrorType.INTERNAL,
            `Batch update partially failed: ${errors.join("; ")}`,
          );
        }

        this.logMetrics("updateBatch", {
          candidatesUpdated: results.length,
          batchSize: updates.length,
        });

        return results;
      },
      "updateBatch",
      { batchSize: updates.length },
    );
  }
}
