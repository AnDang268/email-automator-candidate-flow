/**
 * OCR Configuration
 * Centralized config for all OCR services
 * NO HARDCODED VALUES - all from environment variables
 */

export interface OCRConfig {
  // OCR.space API settings
  ocrSpace: {
    enabled: boolean;
    apiKey: string;
    endpoint: string;
    engine: string;
    language: string;
    scale: boolean;
    detectOrientation: boolean;
    monthlyLimit: number;
  };
  
  // Tesseract.js settings
  tesseract: {
    enabled: boolean;
    language: string;
    scale: number;
    minConfidence: number;
  };
  
  // Hybrid OCR settings
  hybrid: {
    enableFallback: boolean;
    tier1ConfidenceThreshold: number;  // Minimum confidence to accept Tesseract result
    tier2Enabled: boolean;              // Use OCR.space as Tier 2
  };
}

/**
 * Load OCR configuration from environment variables
 */
export function loadOCRConfig(): OCRConfig {
  return {
    ocrSpace: {
      enabled: !!import.meta.env.VITE_OCR_SPACE_API_KEY,
      apiKey: import.meta.env.VITE_OCR_SPACE_API_KEY || '',
      endpoint: import.meta.env.VITE_OCR_SPACE_ENDPOINT || 'https://api.ocr.space/parse/image',
      engine: import.meta.env.VITE_OCR_SPACE_ENGINE || '2',
      language: import.meta.env.VITE_OCR_SPACE_LANGUAGE || 'vie',
      scale: import.meta.env.VITE_OCR_SPACE_SCALE === 'true',
      detectOrientation: import.meta.env.VITE_OCR_SPACE_DETECT_ORIENTATION === 'true',
      monthlyLimit: Number(import.meta.env.VITE_OCR_SPACE_MONTHLY_LIMIT) || 25000,
    },
    
    tesseract: {
      enabled: true,  // Always enabled (client-side, free)
      language: 'vie',
      scale: 4.0,
      minConfidence: 0.15,
    },
    
    hybrid: {
      enableFallback: true,  // Enable automatic fallback
      tier1ConfidenceThreshold: 0.70,  // Use Tier 2 if Tesseract < 70%
      tier2Enabled: !!import.meta.env.VITE_OCR_SPACE_API_KEY,
    },
  };
}

/**
 * Get current OCR configuration
 */
export const ocrConfig = loadOCRConfig();

/**
 * Validate OCR configuration
 */
export function validateOCRConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (ocrConfig.hybrid.tier2Enabled && !ocrConfig.ocrSpace.apiKey) {
    errors.push('OCR.space Tier 2 enabled but API key is missing');
  }
  
  if (ocrConfig.ocrSpace.monthlyLimit < 1000) {
    errors.push('OCR.space monthly limit too low (< 1000)');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Log OCR configuration (safe - no sensitive data)
 */
export function logOCRConfig(): void {
  console.log('🔧 OCR Configuration:', {
    tesseract: {
      enabled: ocrConfig.tesseract.enabled,
      language: ocrConfig.tesseract.language,
      scale: ocrConfig.tesseract.scale,
    },
    ocrSpace: {
      enabled: ocrConfig.ocrSpace.enabled,
      endpoint: ocrConfig.ocrSpace.endpoint,
      engine: ocrConfig.ocrSpace.engine,
      language: ocrConfig.ocrSpace.language,
      hasApiKey: !!ocrConfig.ocrSpace.apiKey,
      monthlyLimit: ocrConfig.ocrSpace.monthlyLimit,
    },
    hybrid: {
      fallbackEnabled: ocrConfig.hybrid.enableFallback,
      tier1Threshold: ocrConfig.hybrid.tier1ConfidenceThreshold,
      tier2Enabled: ocrConfig.hybrid.tier2Enabled,
    },
  });
}
