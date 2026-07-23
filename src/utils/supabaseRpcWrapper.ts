/**
 * 🛡️ Supabase RPC Wrapper with Graceful Error Handling
 *
 * Wraps Supabase RPC calls to handle common network errors gracefully
 */

import { supabase } from "@/integrations/supabase/client";

export interface RpcResult<T = any> {
  data?: T;
  error?: any;
  success: boolean;
  fallback?: boolean;
}

/**
 * Safe wrapper for Supabase RPC calls with graceful error handling
 */
export async function safeSupabaseRpc<T = any>(
  functionName: string,
  params?: Record<string, any>,
): Promise<RpcResult<T>> {
  try {
    const { data, error } = await supabase.rpc(functionName, params);

    if (error) {
      console.warn(`RPC call ${functionName} failed:`, error);
      return {
        success: false,
        error,
        fallback: false,
      };
    }

    return {
      data,
      success: true,
      fallback: false,
    };
  } catch (networkError) {
    console.warn(
      `RPC call ${functionName} network error (graceful fallback):`,
      networkError,
    );

    // Return graceful fallback result
    return {
      success: false,
      error: networkError,
      fallback: true,
    };
  }
}

/**
 * Safe wrapper for database setup operations with fallback to demo mode
 */
export async function safeDatabaseSetup(
  setupFunction: () => Promise<any>,
  fallbackMessage: string = "Database setup không khả dụng, chuyển sang demo mode",
): Promise<RpcResult> {
  try {
    const result = await setupFunction();
    return {
      success: true,
      data: result,
      fallback: false,
    };
  } catch (error) {
    console.warn("Database setup failed, using demo mode:", error);
    return {
      success: false,
      error,
      fallback: true,
      data: { message: fallbackMessage },
    };
  }
}

/**
 * Safe wrapper for auth-related RPC calls
 */
export async function safeAuthRpc<T = any>(
  functionName: string,
  params?: Record<string, any>,
  fallbackData?: T,
): Promise<RpcResult<T>> {
  const result = await safeSupabaseRpc<T>(functionName, params);

  if (!result.success && fallbackData) {
    return {
      success: true,
      data: fallbackData,
      fallback: true,
    };
  }

  return result;
}
