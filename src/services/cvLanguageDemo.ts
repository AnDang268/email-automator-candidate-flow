/**
 * 🎯 CV LANGUAGE EXTRACTION DEMO
 * 
 * Service để demo tính năng trích xuất CV theo ngôn ngữ
 * Hiển thị sự khác biệt giữa các phương pháp extraction
 */

import { LanguageSpecificCVExtractor } from './languageSpecificCVExtractor';
import { UniversalCVExtractor } from './universalCVExtractor';
import { FixedVietnameseCVExtractor } from './fixedVietnameseCVExtractor';

export interface DemoResult {
  method: string;
  success: boolean;
  data?: Record<string, unknown>;
  errors: string[];
  warnings: string[];
  processing_time: number;
  confidence?: number;
  language?: string;
}

export interface DemoComparison {
  filename: string;
  textLength: number;
  results: DemoResult[];
  recommendation: string;
  bestMethod: string;
}

export class CVLanguageDemoService {
  
  /**
   * 🎯 DEMO COMPARISON - So sánh các phương pháp extraction
   */
  static async runExtractionComparison(text: string, fileName: string): Promise<DemoComparison> {
    console.log(`🎯 Running CV extraction comparison demo for: ${fileName}`);
    
    const results: DemoResult[] = [];
    
    // Method 1: Language-Specific Extractor (NEW)
    const languageSpecificResult = await this.testLanguageSpecificExtractor(text, fileName);
    results.push(languageSpecificResult);
    
    // Method 2: Universal Extractor (EXISTING)
    const universalResult = await this.testUniversalExtractor(text, fileName);
    results.push(universalResult);
    
    // Method 3: Fixed Vietnamese Extractor (EXISTING)
    const vietnameseResult = await this.testVietnameseExtractor(text, fileName);
    results.push(vietnameseResult);
    
    // Analyze results and provide recommendation
    const analysis = this.analyzeResults(results);
    
    const comparison: DemoComparison = {
      filename: fileName,
      textLength: text.length,
      results,
      recommendation: analysis.recommendation,
      bestMethod: analysis.bestMethod
    };
    
    console.log('🎯 Demo comparison completed:', {
      filename: fileName,
      bestMethod: analysis.bestMethod,
      totalMethods: results.length,
      successfulMethods: results.filter(r => r.success).length
    });
    
    return comparison;
  }
  
  /**
   * 🌐 TEST LANGUAGE-SPECIFIC EXTRACTOR
   */
  private static async testLanguageSpecificExtractor(text: string, fileName: string): Promise<DemoResult> {
    const startTime = Date.now();
    
    try {
      console.log('🌐 Testing Language-Specific Extractor...');
      
      const result = await LanguageSpecificCVExtractor.extractCV(text, fileName);
      
      return {
        method: 'Language-Specific Extractor (NEW)',
        success: result.success,
        data: result.data,
        errors: result.errors,
        warnings: result.warnings,
        processing_time: Date.now() - startTime,
        confidence: result.data?.confidence_score,
        language: result.data?.language
      };
      
    } catch (error) {
      return {
        method: 'Language-Specific Extractor (NEW)',
        success: false,
        errors: [`Extraction failed: ${error.message}`],
        warnings: [],
        processing_time: Date.now() - startTime
      };
    }
  }
  
  /**
   * 🔄 TEST UNIVERSAL EXTRACTOR
   */
  private static async testUniversalExtractor(text: string, fileName: string): Promise<DemoResult> {
    const startTime = Date.now();
    
    try {
      console.log('🔄 Testing Universal Extractor...');
      
      const result = UniversalCVExtractor.extractCandidateInfo(text, fileName);
      
      return {
        method: 'Universal Extractor (EXISTING)',
        success: !!result,
        data: result,
        errors: result ? [] : ['No data extracted'],
        warnings: [],
        processing_time: Date.now() - startTime,
        confidence: result?.confidence_score,
        language: result?.language
      };
      
    } catch (error) {
      return {
        method: 'Universal Extractor (EXISTING)',
        success: false,
        errors: [`Extraction failed: ${error.message}`],
        warnings: [],
        processing_time: Date.now() - startTime
      };
    }
  }
  
  /**
   * 🇻🇳 TEST VIETNAMESE EXTRACTOR
   */
  private static async testVietnameseExtractor(text: string, fileName: string): Promise<DemoResult> {
    const startTime = Date.now();
    
    try {
      console.log('🇻🇳 Testing Fixed Vietnamese Extractor...');
      
      const result = FixedVietnameseCVExtractor.extractCandidateInfo(text, fileName);
      
      return {
        method: 'Fixed Vietnamese Extractor (EXISTING)',
        success: !!result,
        data: result,
        errors: result ? [] : ['No data extracted'],
        warnings: [],
        processing_time: Date.now() - startTime,
        language: 'vietnamese'
      };
      
    } catch (error) {
      return {
        method: 'Fixed Vietnamese Extractor (EXISTING)',
        success: false,
        errors: [`Extraction failed: ${error.message}`],
        warnings: [],
        processing_time: Date.now() - startTime
      };
    }
  }
  
  /**
   * 📊 ANALYZE RESULTS
   */
  private static analyzeResults(results: DemoResult[]): { recommendation: string; bestMethod: string } {
    const successfulResults = results.filter(r => r.success);
    
    if (successfulResults.length === 0) {
      return {
        recommendation: 'Tất cả phương pháp đều thất bại. Khuyến nghị nhập thủ công hoặc cải thiện chất lượng PDF.',
        bestMethod: 'none'
      };
    }
    
    // Score each method
    const scoredResults = successfulResults.map(result => {
      let score = 0;
      
      // Base success score
      score += 30;
      
      // Confidence score (if available)
      if (result.confidence) {
        score += result.confidence * 40;
      }
      
      // Language detection bonus
      if (result.language && result.language !== 'mixed') {
        score += 10;
      }
      
      // Data completeness
      if (result.data) {
        if (result.data.full_name && result.data.full_name !== 'Unknown' && !result.data.full_name.startsWith('Candidate ')) score += 15;
        if (result.data.email) score += 10;
        if (result.data.phone) score += 8;
        if (result.data.address) score += 3;
        if (result.data.skills) score += 2;
      }
      
      // Processing time penalty (slower = lower score)
      if (result.processing_time > 5000) score -= 5;
      if (result.processing_time > 10000) score -= 10;
      
      return { ...result, score };
    });
    
    // Find best method
    const bestResult = scoredResults.reduce((best, current) => 
      current.score > best.score ? current : best
    );
    
    let recommendation = '';
    
    if (bestResult.method.includes('Language-Specific')) {
      recommendation = `🌟 Khuyến nghị sử dụng Language-Specific Extractor mới với độ tin cậy ${Math.round((bestResult.confidence || 0) * 100)}% và ngôn ngữ được phát hiện: ${bestResult.language || 'unknown'}.`;
    } else if (bestResult.method.includes('Universal')) {
      recommendation = `📊 Universal Extractor cho kết quả tốt nhất với confidence ${Math.round((bestResult.confidence || 0) * 100)}%.`;
    } else {
      recommendation = `🇻🇳 Fixed Vietnamese Extractor phù hợp cho CV tiếng Việt này.`;
    }
    
    // Add comparison insight
    const languageSpecificResult = scoredResults.find(r => r.method.includes('Language-Specific'));
    const otherResults = scoredResults.filter(r => !r.method.includes('Language-Specific'));
    
    if (languageSpecificResult && otherResults.length > 0) {
      const avgOtherScore = otherResults.reduce((sum, r) => sum + r.score, 0) / otherResults.length;
      const improvement = ((languageSpecificResult.score - avgOtherScore) / avgOtherScore * 100);
      
      if (improvement > 10) {
        recommendation += ` Language-Specific Extractor cải thiện ${Math.round(improvement)}% so với các phương pháp cũ.`;
      }
    }
    
    return {
      recommendation,
      bestMethod: bestResult.method
    };
  }
  
  /**
   * 📋 GENERATE DEMO REPORT
   */
  static generateDemoReport(comparison: DemoComparison): string {
    let report = `📊 BÁO CÁO SO SÁNH EXTRACTION\n`;
    report += `File: ${comparison.filename}\n`;
    report += `Text length: ${comparison.textLength} characters\n\n`;
    
    report += `🏆 PHƯƠNG PHÁP TỐT NHẤT: ${comparison.bestMethod}\n`;
    report += `💡 ${comparison.recommendation}\n\n`;
    
    report += `📈 CHI TIẾT KẾT QUẢ:\n`;
    
    comparison.results.forEach((result, index) => {
      report += `\n${index + 1}. ${result.method}\n`;
      report += `   ✅ Thành công: ${result.success ? 'Có' : 'Không'}\n`;
      
      if (result.success && result.data) {
        report += `   👤 Tên: ${result.data.full_name || 'Không có'}\n`;
        report += `   📧 Email: ${result.data.email || 'Không có'}\n`;
        report += `   📱 Phone: ${result.data.phone || 'Không có'}\n`;
        report += `   🌐 Ngôn ngữ: ${result.language || 'Không xác định'}\n`;
        report += `   🎯 Độ tin cậy: ${result.confidence ? Math.round(result.confidence * 100) + '%' : 'N/A'}\n`;
      }
      
      report += `   ⏱️ Thời gian: ${result.processing_time}ms\n`;
      
      if (result.errors.length > 0) {
        report += `   ❌ Lỗi: ${result.errors.join(', ')}\n`;
      }
      
      if (result.warnings.length > 0) {
        report += `   ⚠️ Cảnh báo: ${result.warnings.join(', ')}\n`;
      }
    });
    
    return report;
  }
  
  /**
   * 🎯 QUICK DEMO FOR SPECIFIC FILE
   */
  static async quickDemo(file: File): Promise<string> {
    try {
      // Extract text first (simplified)
      const text = await file.text();
      
      if (text.length < 50) {
        return '❌ File quá ngắn để demo extraction.';
      }
      
      const comparison = await this.runExtractionComparison(text, file.name);
      return this.generateDemoReport(comparison);
      
    } catch (error) {
      return `❌ Demo thất bại: ${error.message}`;
    }
  }
}