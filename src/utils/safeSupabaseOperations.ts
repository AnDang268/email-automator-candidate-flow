/**
 * 🛡️ Safe Supabase Operations
 *
 * Utility functions để handle Supabase operations với conflict resolution
 * và error handling tốt hơn
 */

import { supabase } from "@/integrations/supabase/client";

export interface SafeUpsertOptions {
  tableName: string;
  data: Record<string, any>;
  conflictFields: string[];
  updateData?: Record<string, any>;
  idField?: string;
  existingId?: string | number;
}

/**
 * Safe upsert operation với conflict detection
 */
export async function safeUpsert(options: SafeUpsertOptions) {
  const {
    tableName,
    data,
    conflictFields,
    updateData,
    idField = "id",
    existingId,
  } = options;

  try {
    if (existingId) {
      // Update existing record
      const updatePayload = updateData || data;
      const result = await supabase
        .from(tableName)
        .update(updatePayload)
        .eq(idField, existingId);

      if (result.error) {
        throw result.error;
      }

      return { data: result.data, error: null, operation: "update" };
    } else {
      // Check for conflicts before insert
      const conflicts = await checkForConflicts(
        tableName,
        data,
        conflictFields,
      );

      if (conflicts.length > 0) {
        const conflictMessages = conflicts
          .map((c) => `${c.field}: "${c.value}"`)
          .join(", ");
        throw new Error(
          `Dữ liệu đã tồn tại (${conflictMessages}). Vui lòng chọn giá trị khác.`,
        );
      }

      // Insert new record
      const result = await supabase.from(tableName).insert([data]);

      if (result.error) {
        // Handle specific error types
        if (result.error.message?.includes("duplicate key value")) {
          throw new Error("Dữ liệu đã tồn tại. Vui lòng kiểm tra lại.");
        } else if (
          result.error.message?.includes("violates foreign key constraint")
        ) {
          throw new Error(
            "Dữ liệu tham chiếu không hợp lệ. Vui lòng kiểm tra lại.",
          );
        } else {
          throw result.error;
        }
      }

      return { data: result.data, error: null, operation: "insert" };
    }
  } catch (error) {
    console.error(`Safe upsert error in ${tableName}:`, error);
    return {
      data: null,
      error: error instanceof Error ? error : new Error("Unknown error"),
      operation: "failed",
    };
  }
}

/**
 * Check for conflicts trước khi insert
 */
async function checkForConflicts(
  tableName: string,
  data: Record<string, any>,
  conflictFields: string[],
): Promise<Array<{ field: string; value: any }>> {
  const conflicts: Array<{ field: string; value: any }> = [];

  for (const field of conflictFields) {
    if (data[field] != null) {
      try {
        const { data: existing, error } = await supabase
          .from(tableName)
          .select("id")
          .eq(field, data[field])
          .single();

        if (existing && !error) {
          conflicts.push({ field, value: data[field] });
        }
      } catch (checkError) {
        // Ignore errors from conflict checks (table might not exist yet)
        console.warn(
          `Conflict check failed for ${tableName}.${field}:`,
          checkError,
        );
      }
    }
  }

  return conflicts;
}

/**
 * Safe delete operation với cascade check
 */
export async function safeDelete(
  tableName: string,
  id: string | number,
  idField: string = "id",
) {
  try {
    const result = await supabase.from(tableName).delete().eq(idField, id);

    if (result.error) {
      if (result.error.message?.includes("violates foreign key constraint")) {
        throw new Error(
          "Không thể xóa vì dữ liệu đang được sử dụng ở nơi khác.",
        );
      } else {
        throw result.error;
      }
    }

    return { success: true, error: null };
  } catch (error) {
    console.error(`Safe delete error in ${tableName}:`, error);
    return {
      success: false,
      error: error instanceof Error ? error : new Error("Unknown error"),
    };
  }
}

/**
 * Retry operation với exponential backoff
 */
export async function retryOperation<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000,
): Promise<T> {
  let lastError: Error;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Unknown error");

      // Don't retry certain errors
      if (
        lastError.message.includes("violates unique constraint") ||
        lastError.message.includes("already exists") ||
        lastError.message.includes("Permission denied")
      ) {
        throw lastError;
      }

      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
        console.warn(
          `Operation failed, retrying in ${delay}ms... (attempt ${attempt + 1}/${maxRetries})`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

/**
 * Batch operation với concurrent limit
 */
export async function batchOperation<T>(
  items: T[],
  operation: (item: T) => Promise<any>,
  concurrency: number = 3,
): Promise<Array<{ item: T; result?: any; error?: Error }>> {
  const results: Array<{ item: T; result?: any; error?: Error }> = [];

  // Process in batches to avoid overwhelming the server
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);

    const batchPromises = batch.map(async (item) => {
      try {
        const result = await operation(item);
        return { item, result };
      } catch (error) {
        return {
          item,
          error: error instanceof Error ? error : new Error("Unknown error"),
        };
      }
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }

  return results;
}
