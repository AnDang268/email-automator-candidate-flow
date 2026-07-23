/**
 * 🔧 OCR Configuration Types
 *
 * Type definitions for OCR provider configurations
 * stored in database with CRUD support
 */

// Base OCR Config (from database)
export interface OCRConfig {
  id: string;
  provider_name:
    | "tesseract"
    | "ocr_space"
    | "google_vision"
    | "azure_ocr"
    | "compdf"
    | string;
  display_name: string;
  description?: string;
  config: OCRProviderConfig;
  enabled: boolean;
  is_default: boolean;
  priority: number;

  // Performance metrics
  success_rate: number;
  avg_processing_time: number;
  total_requests: number;
  failed_requests: number;

  // Usage tracking
  current_month_usage: number;
  usage_month?: string;

  // Metadata
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

// Provider-specific configurations
export type OCRProviderConfig =
  | TesseractConfig
  | OCRSpaceConfig
  | GoogleVisionConfig
  | AzureOCRConfig
  | CompDFConfig;

// Tesseract.js configuration
export interface TesseractConfig {
  language: string; // 'vie', 'eng', etc.
  scale: number; // 1.0 - 4.0
  detectOrientation: boolean;
  confidenceThreshold: number; // 0-100
}

// OCR.space configuration
export interface OCRSpaceConfig {
  apiKey: string;
  endpoint: string;
  engine: "1" | "2"; // Engine 2 better for Vietnamese
  language: string;
  scale: boolean;
  detectOrientation: boolean;
  monthlyLimit: number;
}

// Google Cloud Vision configuration
export interface GoogleVisionConfig {
  apiKey: string;
  endpoint: string;
  features: string[];
  languageHints: string[];
}

// Azure Computer Vision configuration
export interface AzureOCRConfig {
  apiKey: string;
  endpoint: string;
  language: string;
  readingOrder: "basic" | "natural";
}

// CompDF configuration
export interface CompDFConfig {
  publicKey: string;
  secretKey: string;
  endpoint: string;
  projectName: string;
}

// OCR Result
export interface OCRResult {
  success: boolean;
  text: string;
  confidence: number;
  provider: string;
  processingTime: number;
  error?: string;
}

// Usage statistics
export interface OCRUsageStats {
  provider_name: string;
  display_name: string;
  current_usage: number;
  monthly_limit?: number;
  percentage: number;
  success_rate: number;
  avg_processing_time: number;
  total_requests: number;
  failed_requests: number;
}

// Form data for creating/updating config
export interface OCRConfigFormData {
  provider_name: string;
  display_name: string;
  description?: string;
  config: Partial<OCRProviderConfig>;
  enabled: boolean;
  is_default: boolean;
  priority: number;
}

// AI Mapping configuration
export interface AIMappingConfig {
  enabled: boolean;
  provider: "gemini" | "openai" | "azure";
  auto_mapping: boolean; // Auto map after OCR
  confidence_threshold: number; // Only map if OCR confidence > threshold
  fields_to_map: string[]; // Which fields to auto-map
}
