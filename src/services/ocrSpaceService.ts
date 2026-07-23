/**
 * OCR.space Service
 *
 * Tier 2 OCR fallback using OCR.space API
 * FREE: 25,000 requests/month
 * Engine 2: Best for Vietnamese text
 *
 * ⚠️ DEPRECATED: Use DynamicOCRConfigService or NewOCRConfigService instead
 * This service has hardcoded values - violates Rule #4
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

/**
 * @deprecated Use DynamicOCRConfigService or NewOCRConfigService for database-driven OCR
 */
export class OCRSpaceService {
  // ❌ REMOVED: Hardcoded API key violates Rule #4 and Rule #6
  // Use database-driven config via DynamicOCRConfigService instead
  private static readonly ENDPOINT = "https://api.ocr.space/parse/image";
  private static readonly ENGINE = "2"; // Engine 2 for Asian languages
  private static readonly LANGUAGE = "vie"; // Vietnamese
  private static readonly MONTHLY_LIMIT = 25000;

  /**
   * Check if OCR.space is available
   * @deprecated Use DynamicOCRConfigService.getEnabledProviderConfigs() instead
   */
  static isAvailable(): boolean {
    console.warn(
      "⚠️ OCRSpaceService.isAvailable() is deprecated. Use DynamicOCRConfigService instead.",
    );
    return false;
  }

  /**
   * Perform OCR on image using OCR.space API
   * @deprecated Use DynamicOCRConfigService with database configuration
   */
  static async performOCR(imageBase64: string): Promise<OCRSpaceResult> {
    throw new Error(
      "❌ OCRSpaceService.performOCR() is deprecated. Use DynamicOCRConfigService or NewOCRConfigService with database-driven configuration instead. Configure OCR providers via System Admin → OCR tab.",
    );
  }

  /**
   * Get current usage statistics
   * @deprecated Use database-tracked usage stats
   */
  static getUsageStats(): OCRSpaceUsageStats {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    // Get usage from localStorage
    const storageKey = "ocrSpaceUsage";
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
        console.error("Error parsing OCR.space usage data:", error);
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
      percentage,
    };
  }

  /**
   * Increment usage counter
   */
  private static incrementUsage(): void {
    const stats = this.getUsageStats();
    const newCount = stats.count + 1;

    localStorage.setItem(
      "ocrSpaceUsage",
      JSON.stringify({
        count: newCount,
        month: stats.month,
      }),
    );

    // Warn if approaching limit
    const warningThreshold = 24000;
    if (newCount >= warningThreshold && newCount < this.MONTHLY_LIMIT) {
      const percentage = Math.round((newCount / this.MONTHLY_LIMIT) * 100);
      console.warn(
        `⚠️ OCR.space usage warning: ${newCount}/${this.MONTHLY_LIMIT} (${percentage}%)`,
      );
    }

    if (newCount >= this.MONTHLY_LIMIT) {
      console.error(
        `🚨 OCR.space monthly limit reached: ${newCount}/${this.MONTHLY_LIMIT}`,
      );
    }
  }

  /**
   * Reset usage counter (for testing)
   */
  static resetUsageStats(): void {
    localStorage.removeItem("ocrSpaceUsage");
    console.log("✅ OCR.space usage stats reset");
  }
}
