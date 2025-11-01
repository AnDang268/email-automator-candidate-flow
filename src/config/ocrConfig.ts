/**
 * OCR Configuration
 * 
 * ⚠️ DEPRECATED: This file violates Rule #4 (Configuration Management)
 * All OCR configuration must come from database via:
 * - DynamicOCRConfigService (ocr_provider_configs table)
 * - NewOCRConfigService (ocr_instance_configs table)
 * - OCRConfigCompatibilityService (migration layer)
 * 
 * Configure OCR providers via System Admin → OCR tab
 * 
 * This file kept only for TYPE DEFINITIONS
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
 * @deprecated Use DynamicOCRConfigService.getProviderConfigs() instead
 * This function loads from environment variables - violates Rule #4
 */
export function loadOCRConfig(): OCRConfig {
  console.warn('⚠️ loadOCRConfig() is deprecated. Use DynamicOCRConfigService or NewOCRConfigService instead.');
  
  return {
    ocrSpace: {
      enabled: false,
      apiKey: '',
      endpoint: 'https://api.ocr.space/parse/image',
      engine: '2',
      language: 'vie',
      scale: false,
      detectOrientation: false,
      monthlyLimit: 25000,
    },
    
    tesseract: {
      enabled: true,  // Always enabled (client-side, free)
      language: 'vie',
      scale: 4.0,
      minConfidence: 0.15,
    },
    
    hybrid: {
      enableFallback: true,
      tier1ConfidenceThreshold: 0.70,
      tier2Enabled: false,
    },
  };
}

/**
 * @deprecated Use DynamicOCRConfigService instead
 */
export const ocrConfig = loadOCRConfig();

/**
 * @deprecated Validation moved to database layer
 */
export function validateOCRConfig(): { valid: boolean; errors: string[] } {
  console.warn('⚠️ validateOCRConfig() is deprecated. Use database-driven validation instead.');
  return { valid: true, errors: [] };
}

/**
 * @deprecated Use database config instead
 */
export function logOCRConfig(): void {
  console.warn('⚠️ logOCRConfig() is deprecated. OCR config now managed via database.');
}
