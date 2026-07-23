/**
 * 🤖 AI Mapping Configuration Types
 *
 * Type definitions for AI auto-mapping after OCR
 */

// AI Mapping Config (from database)
export interface AIMappingConfig {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;

  // AI Provider
  ai_provider: "gemini" | "openai" | "azure" | "claude";
  ai_model?: string;

  // Trigger conditions
  auto_trigger: boolean;
  min_ocr_confidence: number;
  max_text_length: number;

  // Field mapping
  fields_to_map: MappingField[];

  // ⭐ NEW: Field mappings for database columns (JSONB structure)
  field_mappings?: {
    candidates: Record<
      string,
      {
        source_field: string;
        target_column?: string;
        required: boolean;
        priority: number;
        validation?: string;
      }
    >;
    candidate_profiles: Record<
      string,
      {
        source_field: string;
        target_column?: string;
        required: boolean;
        priority: number;
        validation?: string;
      }
    >;
  };

  // Trigger conditions (JSONB)
  trigger_conditions?: {
    auto_trigger?: boolean;
    trigger_on_import?: boolean;
    min_ocr_confidence?: number;
    skip_if_fields_exist?: boolean;
    trigger_on_email_attachment?: boolean;
  };

  // Validation rules (JSONB)
  validation_rules?: {
    [field: string]: {
      pattern?: string;
      required?: boolean;
      format?: string;
      min?: number;
      max?: number;
      min_age?: number;
      max_age?: number;
      currency?: string;
    };
  };

  // Fallback strategy (JSONB)
  fallback_strategy?: {
    retry_count?: number;
    on_ai_failure?: string;
    timeout_seconds?: number;
    on_partial_extraction?: string;
    on_validation_failure?: string;
  };

  // Prompts
  system_prompt?: string;
  user_prompt_template?: string;

  // Validation
  validate_before_apply: boolean;
  confidence_threshold: number;

  // Fallback
  fallback_to_manual: boolean;

  // Performance
  timeout_seconds: number;
  retry_on_failure: boolean;
  max_retries: number;

  // Statistics
  total_mappings: number;
  successful_mappings: number;
  failed_mappings: number;
  avg_confidence: number;
  avg_processing_time: number;

  // Metadata
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

// Field definition for mapping
export interface MappingField {
  field: string; // Field name in database
  required: boolean;
  priority: number;
  description: string;
  validation_pattern?: string; // Regex pattern for validation
  example?: string;
}

// AI Mapping Result
export interface AIMappingResult {
  success: boolean;
  confidence: number;
  mappedData: Record<string, any>;
  processing_time: number;
  provider: string;
  model?: string;
  error?: string;
  warnings?: string[];
}

// Form data for creating/updating AI mapping config
export interface AIMappingConfigFormData {
  name: string;
  description?: string;
  enabled: boolean;
  ai_provider: "gemini" | "openai" | "azure" | "claude";
  ai_model?: string;
  auto_trigger: boolean;
  min_ocr_confidence: number;
  max_text_length: number;
  fields_to_map: MappingField[];
  system_prompt?: string;
  user_prompt_template?: string;
  validate_before_apply: boolean;
  confidence_threshold: number;
  fallback_to_manual: boolean;
  timeout_seconds: number;
  retry_on_failure: boolean;
  max_retries: number;
}

// AI Mapping Statistics
export interface AIMappingStats {
  config_name: string;
  total_mappings: number;
  successful_mappings: number;
  failed_mappings: number;
  success_rate: number;
  avg_confidence: number;
  avg_processing_time: number;
}

// Import flow state with AI mapping
export interface ImportFlowState {
  step: "upload" | "ocr" | "ai_mapping" | "review" | "confirm";

  // OCR data
  ocr_result?: {
    text: string;
    confidence: number;
    provider: string;
  };

  // AI mapping data
  ai_mapping_enabled: boolean;
  ai_mapping_result?: AIMappingResult;

  // Form data
  form_data: Record<string, any>;

  // User decisions
  user_reviewed: boolean;
  user_accepted: boolean;
}
