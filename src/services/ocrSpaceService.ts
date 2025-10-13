/**
 * OCR.space Service
 * 
 * Tier 2 OCR fallback using OCR.space API
 * FREE: 25,000 requests/month
 * Engine 2: Best for Vietnamese text
 */

export interface OCRSpaceResult {
  text: string;
  confidence: number;
  method: string;
  processingTime: number;
  engine: string;
}

export interface OCRSpaceUsageStats {
  count: number;
  month: string;
  remaining: number;
  percentage: number;
}

export class OCRSpaceService {
  private static readonly API_KEY = import.meta.env.VITE_OCR_SPACE_API_KEY || 'K87989264488957';
  private static readonly ENDPOINT = 'https://api.ocr.space/parse/image';
  private static readonly ENGINE = '2'; // Engine 2 for Asian languages
  private static readonly LANGUAGE = 'vie'; // Vietnamese
  private static readonly MONTHLY_LIMIT = 25000;

  /**
   * Check if OCR.space is available
   */
  static isAvailable(): boolean {
    if (!this.API_KEY) {
      console.warn('⚠️ OCR.space API key not configured');
      return false;
    }

    // Check if we're within rate limit
    const usage = this.getUsageStats();
    if (usage.count >= this.MONTHLY_LIMIT) {
      console.warn(`⚠️ OCR.space monthly limit reached: ${usage.count}/${this.MONTHLY_LIMIT}`);
      return false;
    }

    return true;
  }

  /**
   * Perform OCR on image using OCR.space API
   */
  static async performOCR(imageBase64: string): Promise<OCRSpaceResult> {
    const startTime = Date.now();
    
    if (!this.isAvailable()) {
      throw new Error('OCR.space service not available');
    }

    console.log('🌐 Starting OCR.space processing...');
    console.log(`📊 Current usage: ${this.getUsageStats().count}/${this.MONTHLY_LIMIT}`);

    try {
      // Prepare request body
      const formData = new URLSearchParams();
      formData.append('apikey', this.API_KEY);
      formData.append('base64Image', `data:image/png;base64,${imageBase64}`);
      formData.append('language', this.LANGUAGE);
      formData.append('isOverlayRequired', 'false');
      formData.append('detectOrientation', 'true');
      formData.append('scale', 'true');
      formData.append('OCREngine', this.ENGINE);
      formData.append('filetype', 'PNG');

      console.log('📤 Sending request to OCR.space API...');

      // Make API request
      const response = await fetch(this.ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData.toString()
      });

      if (!response.ok) {
        throw new Error(`OCR.space API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();

      console.log('📥 OCR.space response received:', {
        isErrored: result.IsErroredOnProcessing,
        hasResults: !!result.ParsedResults
      });

      // Check for API errors
      if (result.IsErroredOnProcessing) {
        const errorMessage = result.ErrorMessage?.[0] || 'Unknown error';
        throw new Error(`OCR.space processing error: ${errorMessage}`);
      }

      if (!result.ParsedResults || result.ParsedResults.length === 0) {
        throw new Error('OCR.space returned no results');
      }

      // Extract text from result
      const parsedText = result.ParsedResults[0].ParsedText || '';
      const exitCode = result.ParsedResults[0].FileParseExitCode;
      
      // Calculate confidence based on exit code
      // 1 = Parsed Successfully (high confidence)
      // 2 = Parsed Partially (medium confidence)
      // 3 = Failed (should throw error)
      let confidence = 0.5;
      if (exitCode === 1) {
        confidence = 0.85; // High confidence
      } else if (exitCode === 2) {
        confidence = 0.65; // Medium confidence
      } else if (exitCode === 3) {
        throw new Error('OCR.space parsing failed');
      }

      const processingTime = Date.now() - startTime;

      // Increment usage counter
      this.incrementUsage();

      const ocrResult: OCRSpaceResult = {
        text: parsedText.trim(),
        confidence,
        method: 'OCR.space API',
        processingTime,
        engine: `Engine ${this.ENGINE}`
      };

      console.log('✅ OCR.space processing completed:', {
        textLength: ocrResult.text.length,
        confidence: Math.round(ocrResult.confidence * 100) + '%',
        processingTime: processingTime + 'ms',
        usage: this.getUsageStats().count + '/' + this.MONTHLY_LIMIT,
        textPreview: ocrResult.text.substring(0, 100) + '...'
      });

      return ocrResult;

    } catch (error) {
      const processingTime = Date.now() - startTime;
      console.error('❌ OCR.space processing failed:', error);
      throw error;
    }
  }

  /**
   * Get current usage statistics
   */
  static getUsageStats(): OCRSpaceUsageStats {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    // Get usage from localStorage
    const storageKey = 'ocrSpaceUsage';
    const storedData = localStorage.getItem(storageKey);
    
    let usage = { count: 0, month: monthKey };
    
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData);
        
        // Reset if new month
        if (parsed.month === monthKey) {
          usage = parsed;
        } else {
          // New month - reset counter
          usage = { count: 0, month: monthKey };
          localStorage.setItem(storageKey, JSON.stringify(usage));
        }
      } catch (error) {
        console.error('Error parsing OCR.space usage data:', error);
      }
    } else {
      // Initialize storage
      localStorage.setItem(storageKey, JSON.stringify(usage));
    }

    const remaining = Math.max(0, this.MONTHLY_LIMIT - usage.count);
    const percentage = Math.round((usage.count / this.MONTHLY_LIMIT) * 100);

    return {
      count: usage.count,
      month: monthKey,
      remaining,
      percentage
    };
  }

  /**
   * Increment usage counter
   */
  private static incrementUsage(): void {
    const stats = this.getUsageStats();
    const newCount = stats.count + 1;
    
    localStorage.setItem('ocrSpaceUsage', JSON.stringify({
      count: newCount,
      month: stats.month
    }));

    // Warn if approaching limit
    const warningThreshold = 24000;
    if (newCount >= warningThreshold && newCount < this.MONTHLY_LIMIT) {
      const percentage = Math.round((newCount / this.MONTHLY_LIMIT) * 100);
      console.warn(`⚠️ OCR.space usage warning: ${newCount}/${this.MONTHLY_LIMIT} (${percentage}%)`);
    }

    if (newCount >= this.MONTHLY_LIMIT) {
      console.error(`🚨 OCR.space monthly limit reached: ${newCount}/${this.MONTHLY_LIMIT}`);
    }
  }

  /**
   * Reset usage counter (for testing)
   */
  static resetUsageStats(): void {
    localStorage.removeItem('ocrSpaceUsage');
    console.log('✅ OCR.space usage stats reset');
  }
}
