import { supabase } from "@/integrations/supabase/client";
import { AuthService } from "./authService";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";
import { EnhancedPDFTextExtractor } from "./enhancedPDFTextExtractor";
import { VietnameseCVExtractor } from "./vietnameseCVExtractor";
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
   * Enhanced PDF content validation and extraction
   */
  static async validateAndExtractPDFContent(
    file: File
  ): Promise<{ isValid: boolean; extractedData: any; sanitizedText: string; errors: string[] }> {
    const errors: string[] = [];
    
    try {
      console.log(`🔍 Enhanced PDF validation and extraction for: ${file.name}`);
      
      // Step 1: Use enhanced PDF text extraction
      let extractionResult;
      try {
        extractionResult = await EnhancedPDFTextExtractor.extractCleanText(file);
        console.log(`✅ Enhanced extraction completed:`, {
          method: extractionResult.method,
          confidence: extractionResult.confidence,
          textLength: extractionResult.text.length,
          vietnameseChars: extractionResult.metadata.vietnameseCharacters
        });
      } catch (extractionError) {
        console.error("❌ Enhanced PDF extraction failed:", extractionError);
        errors.push("Không thể trích xuất nội dung từ PDF");
        return { isValid: false, extractedData: null, sanitizedText: "", errors };
      }
      
      // Step 2: Validate extraction quality
      if (!extractionResult.text || extractionResult.text.length < 50) {
        errors.push("PDF không chứa đủ nội dung text");
        return { isValid: false, extractedData: null, sanitizedText: "", errors };
      }
      
      if (extractionResult.confidence < 0.3) {
        errors.push("Chất lượng trích xuất PDF thấp");
      }
      
      // Step 3: Use Vietnamese CV extractor for candidate information
      let candidateInfo;
      try {
        candidateInfo = VietnameseCVExtractor.extractCandidateInfo(extractionResult.text, file.name);
        console.log(`✅ Vietnamese CV extraction completed:`, {
          name: candidateInfo.full_name,
          email: candidateInfo.email,
          phone: candidateInfo.phone
        });
      } catch (cvError) {
        console.error("❌ Vietnamese CV extraction failed:", cvError);
        errors.push("Không thể trích xuất thông tin ứng viên");
        return { isValid: false, extractedData: null, sanitizedText: "", errors };
      }
      
      // Step 4: Validate extracted candidate information
      if (candidateInfo.full_name === "Unknown Candidate" || candidateInfo.full_name === "Unknown Name") {
        errors.push("Không tìm thấy tên ứng viên hợp lệ");
      }
      
      if (!candidateInfo.email || candidateInfo.email.includes("@candidate.local")) {
        errors.push("Không tìm thấy email hợp lệ");
      }
      
      // Step 5: Sanitize content for safe database storage
      const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(candidateInfo.extractedText);
      
      // Step 6: Validate sanitized content
      if (sanitizedText.length > 500000) { // 500KB limit
        errors.push("Nội dung PDF quá lớn để lưu trữ");
      }
      
      // Step 7: Test JSON serialization
      try {
        JSON.stringify(sanitizedText);
        JSON.stringify(candidateInfo);
      } catch (jsonError) {
        console.error("❌ JSON serialization failed:", jsonError);
        errors.push("Nội dung chứa ký tự không hợp lệ");
        return { isValid: false, extractedData: null, sanitizedText: "", errors };
      }
      
      // Step 8: Filter out PDF metadata from content
      const cleanContent = this.filterPDFMetadata(sanitizedText);
      
      const isValid = errors.length === 0 || (errors.length === 1 && errors[0].includes("email"));
      
      console.log(`📋 PDF validation result:`, {
        isValid,
        nameFound: candidateInfo.full_name !== "Unknown Candidate",
        emailFound: !candidateInfo.email.includes("@candidate.local"),
        textLength: cleanContent.length,
        errors: errors.length
      });
      
      return {
        isValid,
        extractedData: candidateInfo,
        sanitizedText: cleanContent,
        errors
      };
      
    } catch (error) {
      console.error("💥 PDF validation and extraction failed:", error);
      errors.push("Lỗi xử lý PDF");
      return { isValid: false, extractedData: null, sanitizedText: "", errors };
    }
  }
  
  /**
   * Filter out PDF metadata and technical content
   */
  static filterPDFMetadata(content: string): string {
    if (!content) return "";
    
    console.log(`🧹 Filtering PDF metadata from ${content.length} characters...`);
    
    let cleaned = content
      // Remove PDF object references
      .replace(/\d+\s+0\s+R\b/g, ' ')
      .replace(/\d+\s+0\s+obj\b/g, ' ')
      .replace(/endobj\b/g, ' ')
      
      // Remove PDF commands and operators
      .replace(/\/Type\s*\/\w+/g, ' ')
      .replace(/\/Filter\s*\/\w+/g, ' ')
      .replace(/\/Length\s*\d+/g, ' ')
      .replace(/\/ProcSet\s*\[[^\]]+\]/g, ' ')
      .replace(/\/Font\s*\{[^}]+\}/g, ' ')
      .replace(/\/MediaBox\s*\[[^\]]+\]/g, ' ')
      .replace(/\/Contents\s*\d+/g, ' ')
      .replace(/\/StructParents\s*\d+/g, ' ')
      
      // Remove font information
      .replace(/\/F\d+\s+\d+\s+Tf/g, ' ')
      .replace(/\/FontDescriptor\s*\d+/g, ' ')
      .replace(/\/FontName\s*\/\w+/g, ' ')
      .replace(/\/Ascent\s*\d+/g, ' ')
      .replace(/\/Descent\s*-?\d+/g, ' ')
      .replace(/\/CapHeight\s*\d+/g, ' ')
      .replace(/\/Flags\s*\d+/g, ' ')
      .replace(/\/FontBBox\s*\[[^\]]+\]/g, ' ')
      .replace(/\/ItalicAngle\s*-?\d+/g, ' ')
      .replace(/\/StemV\s*\d+/g, ' ')
      
      // Remove positioning commands
      .replace(/BT\b/g, ' ')
      .replace(/ET\b/g, ' ')
      .replace(/Tj\b/g, ' ')
      .replace(/TJ\b/g, ' ')
      .replace(/Td\b/g, ' ')
      .replace(/TD\b/g, ' ')
      
      // Remove garbled character sequences
      .replace(/[^\w\s\-@.,:;!()\[\]{}'"áàảãạâầấẩẫậăằắẳẵặéèẻẽẹêềếểễệíìỉĩịóòỏõọôồốổỗộơờớởỡợúùủũụưừứửữựýỳỷỹỵđĐ]/g, ' ')
      
      // Remove excessive numbers and special sequences
      .replace(/\b\d+\s+\d+\s+\d+\b/g, ' ')
      .replace(/\b[0-9a-fA-F]{8,}\b/g, ' ')
      
      // Clean up spaces
      .replace(/\s+/g, ' ')
      .trim();
    
    // Remove lines that are mostly metadata
    const lines = cleaned.split('\n');
    const cleanLines = lines.filter(line => {
      const trimmedLine = line.trim();
      
      // Skip empty lines
      if (trimmedLine.length === 0) return false;
      
      // Skip lines that are mostly PDF metadata
      const metadataTerms = ['Type', 'obj', 'endobj', 'Filter', 'Length', 'ProcSet', 'Font', 'MediaBox', 'Contents', 'StructParents'];
      const hasMetadata = metadataTerms.some(term => trimmedLine.includes(term));
      if (hasMetadata) return false;
      
      // Skip lines with excessive special characters
      const specialCharCount = (trimmedLine.match(/[^\w\s\-@.,:;!()\[\]{}'"áàảãạâầấẩẫậăằắẳẵặéèẻẽẹêềếểễệíìỉĩịóòỏõọôồốổỗộơờớởỡợúùủũụưừứửữựýỳỷỹỵđĐ]/g) || []).length;
      if (specialCharCount > trimmedLine.length * 0.5) return false;
      
      // Keep lines that look like real content
      return trimmedLine.length > 3;
    });
    
    const finalCleaned = cleanLines.join('\n').trim();
    
    console.log(`✅ Metadata filtering completed: ${content.length} → ${finalCleaned.length} characters`);
    
    return finalCleaned;
  }
  
  /**
   * Validate and sanitize PDF content before database insertion (LEGACY - keeping for compatibility)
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
      
      // 2. Filter PDF metadata first
      const filteredText = this.filterPDFMetadata(extractedText);
      
      // 3. Unicode sanitization
      const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(filteredText);
      
      // 4. JSON serialization test
      try {
        JSON.stringify(sanitizedText);
      } catch (jsonError) {
        errors.push("Nội dung chứa ký tự không hợp lệ");
        return { isValid: false, sanitizedText: "", errors };
      }
      
      // 5. Database field length validation
      if (sanitizedText.length > 500000) { // 500KB limit
        errors.push("Nội dung PDF quá lớn");
      }
      
      // 6. Check for essential information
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
  /**
   * Create candidate profile with enhanced PDF extraction and validation
   */
  static async createCandidateProfileSafely(file: File, jobId?: string): Promise<Record<string, unknown> | null> {
    try {
      console.log(`🚀 Creating candidate profile safely for: ${file.name}`);
      
      // Step 1: Enhanced PDF validation and extraction
      const validationResult = await this.validateAndExtractPDFContent(file);
      
      if (!validationResult.isValid) {
        const errorMessage = `PDF validation failed: ${validationResult.errors.join(', ')}`;
        console.error("❌", errorMessage);
        throw new Error(errorMessage);
      }
      
      const candidateData = validationResult.extractedData;
      console.log(`✅ Enhanced extraction successful for: ${candidateData.full_name}`);
      
      // Step 2: Prepare candidate profile data
      const candidateProfileData = {
        full_name: candidateData.full_name,
        email: candidateData.email,
        phone: candidateData.phone || null,
        address: candidateData.address || null,
        linkedin_url: candidateData.linkedin_url || null,
        skills: candidateData.skills ? candidateData.skills.substring(0, 2000) : null,
        experience: candidateData.experience ? candidateData.experience.substring(0, 3000) : null,
        education: candidateData.education ? candidateData.education.substring(0, 1000) : null,
        cv_summary: validationResult.sanitizedText.substring(0, 2000), // Limit to 2000 chars
        gender: candidateData.gender || null,
      };
      
      // Step 3: Create candidate profile
      const candidateProfile = await AuthService.safeDatabaseOperation(
        async () => {
          const { data, error } = await supabase
            .from("candidate_profiles")
            .insert(candidateProfileData)
            .select()
            .single();
            
          if (error) throw error;
          return data;
        },
        "tạo candidate profile"
      );
      
      console.log(`✅ Candidate profile created with ID: ${candidateProfile.id}`);
      
      // Step 4: Create document record
      await this.createDocumentSafely(candidateProfile.id, file, validationResult.sanitizedText);
      
      // Step 5: Create application if job specified
      if (jobId) {
        await this.createApplicationSafely({
          candidate_id: candidateProfile.id,
          job_id: jobId,
          status: "PENDING",
          priority: 3,
          start_date: new Date().toISOString(),
          email_sent: false,
          auto_processed: true
        });
      }
      
      return candidateProfile;
      
    } catch (error) {
      console.error("💥 Create candidate profile safely failed:", error);
      throw error;
    }
  }
  
  /**
   * Create document record safely with clean content
   */
  static async createDocumentSafely(candidateId: string, file: File, cleanContent: string): Promise<Record<string, unknown> | null> {
    try {
      console.log(`📄 Creating document for candidate: ${candidateId}`);
      
      // Validate content size for document storage
      let documentContent = cleanContent;
      if (documentContent.length > 100000) { // 100KB limit for documents
        documentContent = documentContent.substring(0, 100000) + "\n\n[CONTENT TRUNCATED]";
        console.warn("⚠️ Document content truncated due to size limit");
      }
      
      // Final content validation
      try {
        JSON.stringify(documentContent);
      } catch (jsonError) {
        console.error("❌ Document content JSON validation failed:", jsonError);
        documentContent = "ERROR: Could not process document content safely";
      }
      
      const documentData = {
        candidate_id: candidateId,
        file_name: file.name,
        file_type: "CV",
        content: documentContent,
        upload_date: new Date().toISOString()
      };
      
      const document = await AuthService.safeDatabaseOperation(
        async () => {
          const { data, error } = await supabase
            .from("documents")
            .insert(documentData)
            .select()
            .single();
            
          if (error) throw error;
          return data;
        },
        "tạo document"
      );
      
      console.log(`✅ Document created with ID: ${document.id}`);
      return document;
      
    } catch (error) {
      console.error("💥 Create document safely failed:", error);
      // Don't throw here - document creation failure shouldn't stop candidate creation
      console.warn("⚠️ Continuing without document creation");
      return null;
    }
  }
}
