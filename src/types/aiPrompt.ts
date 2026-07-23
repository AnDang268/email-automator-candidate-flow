// AI Extraction Prompt Types

export type AIPromptFieldType =
  | "string"
  | "number"
  | "email"
  | "phone"
  | "date";

export interface AIExtractionPrompt {
  id: string;
  field_name: string;
  display_name: string;
  prompt_template: string;
  example_input?: string;
  example_output?: string;
  field_type: AIPromptFieldType;
  is_required: boolean;
  is_active: boolean;
  priority: number;
  validation_regex?: string;

  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface CreateAIPromptDTO {
  field_name: string;
  display_name: string;
  prompt_template: string;
  example_input?: string;
  example_output?: string;
  field_type: AIPromptFieldType;
  is_required?: boolean;
  is_active?: boolean;
  priority?: number;
  validation_regex?: string;
}

export interface UpdateAIPromptDTO extends Partial<CreateAIPromptDTO> {
  id: string;
}

// Kết quả extraction từ AI
export interface AIExtractionResult {
  field_name: string;
  value: any;
  confidence?: number;
  raw_response?: string;
  validated: boolean;
  validation_error?: string;
}
