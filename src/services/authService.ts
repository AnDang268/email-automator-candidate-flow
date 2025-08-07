import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * Enhanced Authentication Service with better error handling and token refresh
 */
export class AuthService {
  /**
   * Check if user session is valid and refresh if needed
   */
  static async validateAndRefreshSession(): Promise<boolean> {
    try {
      const { data: session, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error("Session validation error:", error);
        
        // Handle specific authentication errors
        if (error.message.includes("Invalid Refresh Token") || 
            error.message.includes("refresh_token_not_found")) {
          console.log("🔄 Attempting to clear invalid session...");
          await supabase.auth.signOut();
          toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          window.location.href = "/auth";
          return false;
        }
        
        return false;
      }
      
      if (!session?.session) {
        console.log("⚠️ No active session found");
        return false;
      }
      
      // Check if token is about to expire (within 5 minutes)
      const expiresAt = session.session.expires_at;
      if (expiresAt) {
        const expirationTime = expiresAt * 1000; // Convert to milliseconds
        const currentTime = Date.now();
        const timeUntilExpiry = expirationTime - currentTime;
        const fiveMinutes = 5 * 60 * 1000;
        
        if (timeUntilExpiry < fiveMinutes) {
          console.log("🔄 Token expiring soon, attempting refresh...");
          const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
          
          if (refreshError) {
            console.error("Token refresh failed:", refreshError);
            await supabase.auth.signOut();
            toast.error("Không thể làm mới phiên đăng nhập. Vui lòng đăng nhập lại.");
            window.location.href = "/auth";
            return false;
          }
          
          if (refreshData?.session) {
            console.log("✅ Token refreshed successfully");
            return true;
          }
        }
      }
      
      return true;
    } catch (error) {
      console.error("Session validation exception:", error);
      return false;
    }
  }
  
  /**
   * Enhanced error handler for database operations
   */
  static handleDatabaseError(error: unknown, operation: string = "database operation"): void {
    console.error(`Database error during ${operation}:`, error);
    
    const errorObj = error as { code?: string; message?: string };
    
    // Handle authentication errors
    if (errorObj.code === "401" || errorObj.message?.includes("JWT")) {
      toast.error("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
      supabase.auth.signOut();
      window.location.href = "/auth";
      return;
    }
    
    // Handle permission errors
    if (errorObj.code === "403" || errorObj.message?.includes("permission")) {
      toast.error("Bạn không có quyền thực hiện thao tác này.");
      return;
    }
    
    // Handle constraint violations
    if (errorObj.code === "23503" || errorObj.message?.includes("violates check constraint")) {
      if (errorObj.message?.includes("applications_priority_valid")) {
        toast.error("Giá trị độ ưu tiên không hợp lệ. Vui lòng chọn từ 1-5.");
      } else if (errorObj.message?.includes("applications_status_valid")) {
        toast.error("Trạng thái ứng dụng không hợp lệ.");
      } else {
        toast.error("Dữ liệu không đáp ứng yêu cầu hệ thống. Vui lòng kiểm tra lại.");
      }
      return;
    }
    
    // Handle network errors
    if (errorObj.code === "406" || errorObj.code === "400") {
      toast.error("Lỗi kết nối với máy chủ. Vui lòng thử lại sau.");
      return;
    }
    
    // Handle Unicode/encoding errors
    if (errorObj.message?.includes("invalid byte sequence") || 
        errorObj.message?.includes("Unicode") ||
        errorObj.message?.includes("encoding")) {
      toast.error("Lỗi mã hóa dữ liệu. Vui lòng kiểm tra nội dung file.");
      return;
    }
    
    // Generic error
    toast.error(`Lỗi ${operation}: ${errorObj.message || "Lỗi không xác định"}`);
  }
  
  /**
   * Retry database operation with exponential backoff
   */
  static async retryDatabaseOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: unknown;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Validate session before each attempt
        const sessionValid = await this.validateAndRefreshSession();
        if (!sessionValid && attempt === 1) {
          throw new Error("Invalid session");
        }
        
        return await operation();
      } catch (error: unknown) {
        lastError = error;
        console.warn(`Database operation attempt ${attempt} failed:`, error);
        
        const errorObj = error as { code?: string; message?: string };
        
        // Don't retry on certain errors
        if (errorObj.code === "401" || 
            errorObj.code === "403" || 
            errorObj.message?.includes("permission") ||
            errorObj.message?.includes("constraint")) {
          break;
        }
        
        // Don't retry on last attempt
        if (attempt === maxRetries) {
          break;
        }
        
        // Exponential backoff
        const delay = baseDelay * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError;
  }
  
  /**
   * Safe database operation wrapper
   */
  static async safeDatabaseOperation<T>(
    operation: () => Promise<T>,
    operationName: string = "database operation"
  ): Promise<T | null> {
    try {
      return await this.retryDatabaseOperation(operation);
    } catch (error) {
      this.handleDatabaseError(error, operationName);
      return null;
    }
  }
}
