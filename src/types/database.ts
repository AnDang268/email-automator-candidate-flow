// Database table types based on actual schema
export interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  address?: string;
  linkedin_url?: string;
  cv_url?: string;
  source?: string;
  gender?: string;
  position?: string; // Vị trí ứng tuyển (user chọn hoặc AI mapped)
  suggested_position?: string; // AI extracted position (tham khảo)
  career_level?: string;
  department?: string;
  ai_confidence_score?: number;
  processing_metadata?: Record<string, unknown>;

  // Lifecycle status (migration: 20251114110000)
  status?: CandidateStatus;
  status_updated_at?: string;
  status_change_reason?: string;

  // Routing template integration (existing from routing_templates system)
  routing_template_id?: string;
  current_stage?: string;
  current_stage_updated_at?: string;
  next_interview_scheduled?: boolean;

  created_at: string;
  updated_at: string;
}

export interface CandidateProfile {
  candidate_id: string;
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
  work_history?: WorkExperience[];
  language_skills?: Record<string, unknown>;
  certs?: Record<string, unknown>;
  education?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface WorkExperience {
  company: string;
  position: string;
  start_date: string;
  end_date?: string;
  is_current?: boolean;
  description?: string;
}

export interface Application {
  id: string;
  candidate_id?: string;
  position: string;
  department?: string;
  status?: string;
  priority?: string;
  hr_handler?: string;
  notes?: string;
  interview_date?: string;
  interview_location?: string;
  interviewer?: string;
  interview_type?: string;
  salary_offer?: number;
  start_date?: string;
  decision_reason?: string;
  email_sent?: boolean;
  auto_processed?: boolean;
  email_template?: string;
  applied_date?: string;
  last_action_date?: string;
  decision_date?: string;
  created_at: string;
  updated_at: string;
}

export interface EmailLog {
  id: string;
  application_id?: string;
  candidate_email?: string;
  template_used?: string;
  subject?: string;
  email_body?: string;
  status?: string;
  error_message?: string;
  n8n_execution_id?: string;
  sent_at?: string;
  opened_at?: string;
  clicked_at?: string;
  replied_at?: string;
  template_variables_complete?: boolean;
  email_quality_score?: number;
}

export interface EmailTemplate {
  id: string;
  template_code: string;
  template_name: string;
  subject_template: string;
  body_template: string;
  subject?: string; // alias for subject_template
  content?: string; // alias for body_template
  variables?: Record<string, unknown>;
  is_active?: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface WebhookQueue {
  id: string;
  table_name?: string;
  operation: string;
  payload?: Record<string, unknown>;
  data?: Record<string, unknown>;
  processed?: boolean;
  processed_at?: string;
  attempts?: number;
  max_attempts?: number;
  error_message?: string;
  created_at: string;
}

// Insert types
export type CandidateInsert = Omit<
  Candidate,
  "id" | "created_at" | "updated_at"
>;
export type CandidateProfileInsert = Omit<
  CandidateProfile,
  "created_at" | "updated_at"
>;
export type ApplicationInsert = Omit<
  Application,
  "id" | "created_at" | "updated_at"
>;

// Update types
export type CandidateUpdate = Partial<CandidateInsert>;
export type CandidateProfileUpdate = Partial<CandidateProfileInsert>;
export type ApplicationUpdate = Partial<ApplicationInsert> & {
  updated_at?: string;
  created_at?: string;
};

// Email queue status view
export interface EmailQueueStatus {
  health_status?: string;
  total_emails_24h?: number;
  successful_emails_24h?: number;
  failed_emails_24h?: number;
  success_rate?: number;
  last_check?: string;
  email_status?: string;
  webhook_id?: string;
  created_at?: string;
  candidate_name?: string;
  candidate_email?: string;
  position?: string;
  status_from?: string;
  target_status?: string;
  template_code?: string;
  attempts?: number;
  max_attempts?: number;
  error_message?: string;
}

// Combined types for UI
export interface CandidateWithApplication extends Candidate {
  application?: Application;
  profile?: CandidateProfile;
}

export interface EmailLogWithCandidate extends EmailLog {
  candidate?: Candidate;
}

// Talent Pool specific interface
export interface TalentPoolCandidate extends Candidate {
  candidate_profiles?: CandidateProfile;
}

// Status types
export type ApplicationStatus = "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT";
export type Priority = "HIGH" | "NORMAL" | "LOW";

// Candidate lifecycle status (migration: 20251114110000)
export type CandidateStatus =
  | "ACTIVE"       // Candidate is actively being considered (default)
  | "SCREENING"    // In CV screening stage
  | "INTERVIEWING" // In interview process
  | "OFFERED"      // Job offer made
  | "HIRED"        // Accepted offer and hired
  | "REJECTED"     // Rejected at any stage
  | "WITHDRAWN"    // Candidate withdrew application
  | "ON_HOLD";     // Temporarily paused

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
  position?: string;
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
  work_history?: WorkExperience[];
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
}
