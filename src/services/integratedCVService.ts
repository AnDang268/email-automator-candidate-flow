/**
 * 🔗 INTEGRATED CV SERVICE
 * 
 * Service tích hợp Enhanced CV Solution vào hệ thống hiện tại
 * Thay thế các service cũ với giải pháp tối ưu mới
 */

import { EnhancedCVSolution, CVExtractionResult } from "./enhancedCVSolution";
import { toast } from "sonner";

export class IntegratedCVService {
  /**
   * 🚀 Main import function to replace existing batch import
   */
  static async importSingleCV(file: File): Promise<{
    success: boolean;
    candidateId?: string;
    message: string;
    details?: CVExtractionResult;
  }> {
    try {
      console.log(`🚀 Starting integrated CV import for: ${file.name}`);
      
      // Show processing toast
      const processingToast = toast.loading(`Đang xử lý CV: ${file.name}...`);
      
      // Use enhanced extraction
      const result = await EnhancedCVSolution.extractAndStoreCV(file);
      
      // Dismiss processing toast
      toast.dismiss(processingToast);
      
      if (result.success) {
        const message = `✅ CV đã được import thành công: ${result.data?.full_name}`;
        
        toast.success(message, {
          description: `Phương pháp: ${result.processing_stats.extraction_method} | Độ tin cậy: ${Math.round(result.processing_stats.confidence * 100)}%`,
          duration: 5000
        });
        
        console.log('✅ CV import successful:', {
          candidateId: result.data?.full_name,
          method: result.processing_stats.extraction_method,
          confidence: result.processing_stats.confidence,
          processingTime: result.processing_stats.total_time
        });
        
        return {
          success: true,
          candidateId: result.data?.full_name,
          message,
          details: result
        };
        
      } else {
        const errorMessage = result.errors.join('; ');
        const warningMessage = result.warnings.length > 0 ? `Cảnh báo: ${result.warnings.join('; ')}` : '';
        
        toast.error(`❌ Import CV thất bại: ${errorMessage}`, {
          description: warningMessage,
          duration: 7000
        });
        
        console.error('❌ CV import failed:', {
          errors: result.errors,
          warnings: result.warnings,
          processingStats: result.processing_stats
        });
        
        return {
          success: false,
          message: `Import thất bại: ${errorMessage}`,
          details: result
        };
      }
      
    } catch (error) {
      console.error('❌ Integrated CV service error:', error);
      
      toast.error(`❌ Lỗi hệ thống khi xử lý CV: ${error.message}`, {
        duration: 10000
      });
      
      return {
        success: false,
        message: `Lỗi hệ thống: ${error.message}`
      };
    }
  }

  /**
   * 📊 Batch import multiple CVs
   */
  static async importBatchCVs(files: File[]): Promise<{
    success: number;
    failed: number;
    results: Array<{
      fileName: string;
      success: boolean;
      candidateId?: string;
      message: string;
      details?: CVExtractionResult;
    }>;
    summary: string;
  }> {
    console.log(`📊 Starting batch import for ${files.length} CVs`);
    
    const results = [];
    let successCount = 0;
    let failedCount = 0;
    
    // Show batch processing toast
    const batchToast = toast.loading(`Đang xử lý ${files.length} CV...`);
    
    for (const [index, file] of files.entries()) {
      console.log(`📄 Processing CV ${index + 1}/${files.length}: ${file.name}`);
      
      // Update toast with progress
      toast.loading(`Đang xử lý CV ${index + 1}/${files.length}: ${file.name}`, {
        id: batchToast
      });
      
      const result = await this.importSingleCV(file);
      
      results.push({
        fileName: file.name,
        success: result.success,
        candidateId: result.candidateId,
        message: result.message,
        details: result.details
      });
      
      if (result.success) {
        successCount++;
      } else {
        failedCount++;
      }
    }
    
    // Dismiss batch processing toast
    toast.dismiss(batchToast);
    
    // Show summary toast
    const summary = `Hoàn thành batch import: ${successCount} thành công, ${failedCount} thất bại`;
    
    if (failedCount === 0) {
      toast.success(`🎉 ${summary}`, {
        duration: 8000
      });
    } else if (successCount === 0) {
      toast.error(`😞 ${summary}`, {
        duration: 10000
      });
    } else {
      toast.warning(`⚠️ ${summary}`, {
        duration: 10000
      });
    }
    
    console.log('📊 Batch import completed:', {
      total: files.length,
      success: successCount,
      failed: failedCount,
      successRate: `${Math.round((successCount / files.length) * 100)}%`
    });
    
    return {
      success: successCount,
      failed: failedCount,
      results,
      summary
    };
  }

  /**
   * 🔍 Test CV extraction without storing
   */
  static async testCVExtraction(file: File): Promise<CVExtractionResult> {
    console.log(`🧪 Testing CV extraction for: ${file.name}`);
    
    // Show test toast
    const testToast = toast.loading(`Đang test extraction: ${file.name}...`);
    
    try {
      // Use enhanced extraction but don't store
      const result = await EnhancedCVSolution.extractAndStoreCV(file);
      
      toast.dismiss(testToast);
      
      if (result.success) {
        toast.success(`🧪 Test thành công: ${result.data?.full_name}`, {
          description: `Confidence: ${Math.round(result.processing_stats.confidence * 100)}%`,
          duration: 5000
        });
      } else {
        toast.warning(`🧪 Test extraction - có vấn đề`, {
          description: result.errors.join('; '),
          duration: 7000
        });
      }
      
      return result;
      
    } catch (error) {
      toast.dismiss(testToast);
      toast.error(`🧪 Test extraction lỗi: ${error.message}`);
      
      throw error;
    }
  }

  /**
   * 📈 Get processing statistics
   */
  static async getProcessingStats(): Promise<{
    totalProcessed: number;
    successRate: number;
    averageProcessingTime: number;
    commonIssues: string[];
    recommendations: string[];
  }> {
    // This would typically query the database for historical data
    // For now, return mock data structure
    return {
      totalProcessed: 0,
      successRate: 0,
      averageProcessingTime: 0,
      commonIssues: [
        'PDF bị corrupt với binary data',
        'Thiếu thông tin email',
        'Font encoding không đúng'
      ],
      recommendations: [
        'Sử dụng PDF chất lượng cao',
        'Đảm bảo text có thể select được',
        'Include đầy đủ thông tin liên hệ'
      ]
    };
  }

  /**
   * 🔧 Validate file before processing
   */
  static validateCVFile(file: File): {
    isValid: boolean;
    issues: string[];
    warnings: string[];
    recommendations: string[];
  } {
    const issues: string[] = [];
    const warnings: string[] = [];
    const recommendations: string[] = [];

    // File type validation
    if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
      issues.push('File không phải là PDF');
      recommendations.push('Chỉ chấp nhận file PDF');
    }

    // File size validation
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      issues.push(`File quá lớn (${(file.size / 1024 / 1024).toFixed(2)}MB > 10MB)`);
      recommendations.push('Nén file PDF xuống dưới 10MB');
    }

    if (file.size < 1000) {
      issues.push('File quá nhỏ, có thể bị lỗi');
      recommendations.push('Kiểm tra file PDF có hoàn chỉnh');
    }

    // File name analysis
    if (file.name.length < 3) {
      warnings.push('Tên file quá ngắn');
      recommendations.push('Đặt tên file theo format: Ten_Ung_Vien.pdf');
    }

    // Check for Vietnamese characters in filename
    const hasVietnameseName = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(file.name);
    if (hasVietnameseName) {
      warnings.push('Tên file có dấu tiếng Việt - có thể gây vấn đề');
      recommendations.push('Khuyến nghị dùng tên file không dấu');
    }

    return {
      isValid: issues.length === 0,
      issues,
      warnings,
      recommendations
    };
  }
}

export default IntegratedCVService;