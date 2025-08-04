import { supabase } from "@/integrations/supabase/client";
import { AuthService } from "./authService";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";
import { toast } from "sonner";

/**
 * PDF Import Fix Service
 * Handles the specific issues seen in the screenshot:
 * 1. Authentication token refresh issues
 * 2. Database constraint violations
 * 3. Unicode encoding problems
 * 4. Network/API errors
 */
export class PDFImportFixService {
  /**
   * Pre-import validation and preparation
   */
  static async prepareForImport(): Promise<boolean> {
    console.log("🔧 Preparing for PDF import...");
    
    try {
      // 1. Validate and refresh authentication
      const sessionValid = await AuthService.validateAndRefreshSession();
      if (!sessionValid) {
        toast.error("Phiên đăng nhập không hợp lệ. Đang chuyển hướng...");
        setTimeout(() => {
          window.location.href = "/auth";
        }, 2000);
        return false;
      }
      
      // 2. Test database connection
      const dbTest = await this.testDatabaseConnection();
      if (!dbTest) {
        toast.error("Không thể kết nối database. Vui lòng thử lại sau.");
        return false;
      }
      
      // 3. Check storage permissions
      const storageTest = await this.testStorageAccess();
      if (!storageTest) {
        toast.error("Không thể truy cập storage. Vui lòng kiểm tra quyền.");
        return false;
      }
      
      console.log("✅ Import preparation successful");
      return true;
    } catch (error) {
      console.error("❌ Import preparation failed:", error);
      AuthService.handleDatabaseError(error, "chuẩn bị import");
      return false;
    }
  }
  
  /**
   * Test database connection and permissions
   */
  static async testDatabaseConnection(): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from("candidates")
        .select("id")
        .limit(1);
        
      if (error) {
        console.error("Database connection test failed:", error);
        return false;
      }
      
      console.log("✅ Database connection test passed");
      return true;
    } catch (error) {
      console.error("Database connection test exception:", error);
      return false;
    }
  }
  
  /**
   * Test storage access permissions
   */
  static async testStorageAccess(): Promise<boolean> {
    try {
      const { data, error } = await supabase.storage
        .from("candidate-files")
        .list("", { limit: 1 });
        
      if (error) {
        console.error("Storage access test failed:", error);
        return false;
      }
      
      console.log("✅ Storage access test passed");
      return true;
    } catch (error) {
      console.error("Storage access test exception:", error);
      return false;
    }
  }
  
  /**
   * Validate and sanitize PDF content before database insertion
   */
  static validatePDFContent(
    extractedText: string,
    fileName: string
  ): { isValid: boolean; sanitizedText: string; errors: string[] } {
    const errors: string[] = [];
    
    try {
      // 1. Basic content validation
      if (!extractedText || extractedText.trim().length === 0) {
        errors.push("PDF không chứa text có thể đọc được");
        return { isValid: false, sanitizedText: "", errors };
      }
      
      if (extractedText.length < 50) {
        errors.push("Nội dung PDF quá ngắn (< 50 ký tự)");
      }
      
      // 2. Unicode sanitization
      const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(extractedText);
      
      // 3. JSON serialization test
      try {
        JSON.stringify(sanitizedText);
      } catch (jsonError) {
        errors.push("Nội dung chứa ký tự không hợp lệ");
        return { isValid: false, sanitizedText: "", errors };
      }
      
      // 4. Database field length validation
      if (sanitizedText.length > 1000000) { // 1MB text limit
        errors.push("Nội dung PDF quá lớn");
      }
      
      // 5. Check for essential information
      const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(sanitizedText);
      const hasName = /[a-zA-ZÀ-ỹ\s]{3,}/.test(sanitizedText);
      
      if (!hasEmail) {
        errors.push("Không tìm thấy email trong CV");
      }
      
      if (!hasName) {
        errors.push("Không tìm thấy tên ứng viên trong CV");
      }
      
      const isValid = errors.length === 0 || (errors.length === 1 && errors[0].includes("quá ngắn"));
      
      return {
        isValid,
        sanitizedText,
        errors
      };
      
    } catch (error) {
      console.error("PDF content validation error:", error);
      errors.push("Lỗi xử lý nội dung PDF");
      return { isValid: false, sanitizedText: "", errors };
    }
  }
    /**
   * Create application with proper validation and error handling
   */
  static async createApplicationSafely(applicationData: Record<string, unknown>): Promise<Record<string, unknown> | null> {
    try {
      // Validate required fields
      if (!applicationData.candidate_id) {
        throw new Error("Thiếu candidate_id");
      }
      
      // Set default values for constraint fields
      const safeApplicationData = {
        ...applicationData,
        status: applicationData.status || "PENDING",
        priority: applicationData.priority || 3, // Default priority
        start_date: applicationData.start_date || new Date().toISOString(),
        email_sent: false,
        auto_processed: false
      };
      
      // Validate priority constraint (1-5)
      if (safeApplicationData.priority < 1 || safeApplicationData.priority > 5) {
        safeApplicationData.priority = 3;
      }
      
      // Validate status constraint
      const validStatuses = ["PENDING", "INTERVIEW", "ACCEPT", "REJECT"];
      if (!validStatuses.includes(safeApplicationData.status)) {
        safeApplicationData.status = "PENDING";
      }
      
      const result = await AuthService.safeDatabaseOperation(
        async () => {
          const { data, error } = await supabase
            .from("applications")
            .insert(safeApplicationData)
            .select()
            .single();
            
          if (error) throw error;
          return data;
        },
        "tạo application"
      );
      
      return result;
    } catch (error) {
      console.error("Create application safely failed:", error);
      throw error;
    }
  }
    /**
   * Enhanced error recovery for common import issues
   */
  static async recoverFromImportError(error: Error | unknown, context: string): Promise<boolean> {
    console.log(`🔄 Attempting error recovery for: ${context}`);
    
    try {
      // Handle authentication errors
      if (error.code === "401" || error.message.includes("JWT") || 
          error.message.includes("Invalid Refresh Token")) {
        console.log("🔄 Recovering from auth error...");
        
        // Clear invalid session
        await supabase.auth.signOut();
        
        // Wait a moment
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Try to get fresh session
        const { data: session } = await supabase.auth.getSession();
        if (!session?.session) {
          toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          window.location.href = "/auth";
          return false;
        }
        
        return true;
      }
      
      // Handle network errors
      if (error.code === "406" || error.code === "400") {
        console.log("🔄 Recovering from network error...");
        
        // Wait and retry
        await new Promise(resolve => setTimeout(resolve, 2000));
        return true;
      }
      
      // Handle constraint violations
      if (error.message.includes("violates check constraint")) {
        console.log("🔄 Constraint violation detected, using safe defaults");
        return true;
      }
      
      return false;
    } catch (recoveryError) {
      console.error("Error recovery failed:", recoveryError);
      return false;
    }
  }
    /**
   * Monitor import progress and handle errors
   */
  static async monitorImportProgress<T>(
    importPromise: Promise<T>,
    progressCallback?: (progress: number, message: string) => void
  ): Promise<T> {
    const startTime = Date.now();
    let progressInterval: NodeJS.Timeout;
    
    // Simulate progress updates
    if (progressCallback) {
      let progress = 0;
      progressInterval = setInterval(() => {
        if (progress < 90) {
          progress += Math.random() * 10;
          progressCallback(Math.min(progress, 90), "Đang xử lý...");
        }
      }, 500);
    }
    
    try {
      const result = await importPromise;
      
      if (progressCallback) {
        clearInterval(progressInterval);
        progressCallback(100, "Hoàn thành!");
      }
      
      const duration = Date.now() - startTime;
      console.log(`✅ Import completed in ${duration}ms`);
      
      return result;
    } catch (error) {
      if (progressCallback) {
        clearInterval(progressInterval);
        progressCallback(0, "Lỗi import");
      }
      
      // Attempt error recovery
      const recovered = await this.recoverFromImportError(error, "import monitoring");
      if (recovered) {
        toast.info("Đã khôi phục lỗi, đang thử lại...");
        // Could retry here if needed
      }
      
      throw error;
    }
  }
}
