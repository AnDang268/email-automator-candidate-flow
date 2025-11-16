/**
 * 📊 Candidate Evaluation Types
 *
 * Types for the candidate evaluation system
 */

export type EvaluationStage =
  | 'screening'      // Initial CV review
  | 'interview_r1'   // First interview round
  | 'interview_r2'   // Second interview round
  | 'final_decision'; // Final hiring decision

export type EvaluationType =
  | 'accept'   // Move to next stage
  | 'reject'   // Reject candidate
  | 'hold'     // Put on hold
  | 'forward'; // Forward to another interviewer

export type EvaluatorRole =
  | 'hr'
  | 'interviewer'
  | 'manager'
  | 'director';

export interface CandidateEvaluation {
  id: string;
  candidate_id: string;
  application_id?: string | null;

  // Evaluation context
  evaluation_stage: EvaluationStage;
  evaluation_type: EvaluationType;

  // Ratings (1-5 scale)
  overall_rating?: number | null;
  technical_rating?: number | null;
  cultural_fit_rating?: number | null;
  communication_rating?: number | null;

  // Detailed feedback
  strengths?: string[] | null;
  weaknesses?: string[] | null;
  notes?: string | null;
  decision_reason?: string | null;

  // Salary and offer (for final decisions)
  salary_offered?: number | null;
  offer_details?: Record<string, any> | null;

  // Evaluator info
  evaluator_id?: string | null;
  evaluator_name?: string | null;
  evaluator_role?: EvaluatorRole | null;
  evaluator_department?: string | null;

  // Metadata
  evaluated_at: string;
  next_interview_date?: string | null;
  next_interview_round?: string | null;
  next_interviewer_id?: string | null;
  next_interviewer_name?: string | null;
  interview_schedule_id?: string | null;
  can_reconsider: boolean;
  is_final: boolean;

  // Timestamps
  created_at: string;
  updated_at: string;
}

export interface CreateEvaluationInput {
  candidate_id: string;
  application_id?: string | null;

  evaluation_stage: EvaluationStage;
  evaluation_type: EvaluationType;

  overall_rating?: number;
  technical_rating?: number;
  cultural_fit_rating?: number;
  communication_rating?: number;

  strengths?: string[];
  weaknesses?: string[];
  notes?: string;
  decision_reason?: string;

  salary_offered?: number;
  offer_details?: Record<string, any>;

  evaluator_role?: EvaluatorRole;
  can_reconsider?: boolean;
  is_final?: boolean;
}

export interface UpdateEvaluationInput {
  overall_rating?: number;
  technical_rating?: number;
  cultural_fit_rating?: number;
  communication_rating?: number;

  strengths?: string[];
  weaknesses?: string[];
  notes?: string;
  decision_reason?: string;

  salary_offered?: number;
  offer_details?: Record<string, any>;

  can_reconsider?: boolean;
  is_final?: boolean;
}

export interface EvaluationSummary {
  total_evaluations: number;
  avg_overall_rating: number;
  avg_technical_rating: number;
  avg_cultural_fit_rating: number;
  stages_completed: EvaluationStage[];
  latest_stage: EvaluationStage | null;
  latest_decision: EvaluationType | null;
  is_rejected: boolean;
  can_reconsider: boolean;
}

export interface EvaluatorStatistics {
  total_evaluations: number;
  avg_overall_rating: number;
  accept_rate: number;
  reject_rate: number;
  avg_time_per_evaluation: number; // in minutes
  evaluations_by_stage: Record<EvaluationStage, number>;
}

// Predefined strength/weakness tags
export const STRENGTH_TAGS = [
  'Strong technical skills',
  'Excellent communication',
  'Cultural fit',
  'Leadership potential',
  'Problem-solving ability',
  'Relevant experience',
  'Quick learner',
  'Team player',
  'Proactive',
  'Attention to detail',
  'Adaptable',
  'Motivated',
  'Industry knowledge',
  'Certifications',
  'Portfolio quality'
] as const;

export const WEAKNESS_TAGS = [
  'Limited experience',
  'Communication issues',
  'Salary expectations too high',
  'Technical gaps',
  'Cultural misfit',
  'Overqualified',
  'Underqualified',
  'Availability concerns',
  'Unclear career goals',
  'Lack of specific skills',
  'Poor presentation',
  'Unstable work history',
  'Geographic constraints'
] as const;

export const STAGE_LABELS: Record<EvaluationStage, string> = {
  screening: 'CV Screening',
  interview_r1: 'Interview Round 1',
  interview_r2: 'Interview Round 2',
  final_decision: 'Final Decision'
};

export const TYPE_LABELS: Record<EvaluationType, string> = {
  accept: 'Accept / Move Forward',
  reject: 'Reject',
  hold: 'Put on Hold',
  forward: 'Forward to Another'
};
