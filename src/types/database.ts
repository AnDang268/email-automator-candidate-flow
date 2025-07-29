import { Database } from "@/integrations/supabase/types";

// Database table types
export type Candidate = Database['public']['Tables']['candidates']['Row'];
export type CandidateProfile = Database['public']['Tables']['candidate_profiles']['Row'];
export type Application = Database['public']['Tables']['applications']['Row'];
export type EmailLog = Database['public']['Tables']['email_logs']['Row'];
export type EmailTemplate = Database['public']['Tables']['email_templates']['Row'];
export type WebhookQueue = Database['public']['Tables']['webhook_queue']['Row'];
export type EmailQueueStatus = Database['public']['Views']['v_email_queue_status']['Row'];

// Insert types
export type CandidateInsert = Database['public']['Tables']['candidates']['Insert'];
export type CandidateProfileInsert = Database['public']['Tables']['candidate_profiles']['Insert'];
export type ApplicationInsert = Database['public']['Tables']['applications']['Insert'];

// Update types
export type CandidateUpdate = Database['public']['Tables']['candidates']['Update'];
export type CandidateProfileUpdate = Database['public']['Tables']['candidate_profiles']['Update'];
export type ApplicationUpdate = Database['public']['Tables']['applications']['Update'];

// Combined types for UI
export interface CandidateWithApplication extends Candidate {
  application?: Application;
  profile?: CandidateProfile;
}

// Talent Pool specific interface
export interface TalentPoolCandidate extends Candidate {
  candidate_profiles?: CandidateProfile;
}

// Status types
export type ApplicationStatus = 'PENDING' | 'INTERVIEW' | 'ACCEPT' | 'REJECT';
export type Priority = 'HIGH' | 'NORMAL' | 'LOW';

// Form data types
export interface CandidateFormData {
  full_name: string;
  email: string;
  phone?: string;
  address?: string;
  linkedin_url?: string;
  cv_url?: string;
  source?: string;
  gender?: string;
}

export interface CandidateProfileFormData {
  birthday?: string;
  marital_status?: string;
  nationality?: string;
  salary_expectation_low?: number;
  salary_expectation_high?: number;
  experience_years?: number;
  career_level?: string;
  job_type?: string;
  preferred_location?: string;
  preferred_industries?: string;
  career_objectives?: string;
  language_skills?: Record<string, string | number | boolean>;
  certs?: Record<string, string | number | boolean>;
  education?: Record<string, string | number | boolean>;
}

export interface ApplicationFormData {
  status: ApplicationStatus;
  position: string;
  department?: string;
  priority?: Priority;
  hr_handler?: string;
  notes?: string;
  interview_date?: string;
  interview_location?: string;
  interviewer?: string;
  interview_type?: string;
  salary_offer?: number;
  start_date?: string;
  decision_reason?: string;
  // Add proper types for metadata
  metadata?: {
    candidate_id?: string;
    position?: string;
    previous_status?: string;
    new_status?: string;
    changed_at?: string;
    email_will_be_sent?: boolean;
    [key: string]: unknown;
  };
  additional_data?: Record<string, unknown>;
  template_variables?: Record<string, unknown>;
}