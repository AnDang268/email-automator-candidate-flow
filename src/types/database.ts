import { Database } from "@/integrations/supabase/types";

// Database table types
export type Candidate = Database['public']['Tables']['candidates']['Row'];
export type Application = Database['public']['Tables']['applications']['Row'];
export type EmailLog = Database['public']['Tables']['email_logs']['Row'];
export type EmailTemplate = Database['public']['Tables']['email_templates']['Row'];

// Insert types
export type CandidateInsert = Database['public']['Tables']['candidates']['Insert'];
export type ApplicationInsert = Database['public']['Tables']['applications']['Insert'];

// Update types
export type CandidateUpdate = Database['public']['Tables']['candidates']['Update'];
export type ApplicationUpdate = Database['public']['Tables']['applications']['Update'];

// Combined types for UI
export interface CandidateWithApplication extends Candidate {
  application?: Application;
}

// Status types
export type ApplicationStatus = 'PENDING' | 'INTERVIEW' | 'ACCEPT' | 'REJECT';
export type Priority = 'HIGH' | 'NORMAL' | 'LOW';

// Form data types
export interface CandidateFormData {
  full_name: string;
  email: string;
  phone?: string;
  linkedin_url?: string;
  cv_url?: string;
  source?: string;
  gender?: string;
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
  decision_reason?: string;
}