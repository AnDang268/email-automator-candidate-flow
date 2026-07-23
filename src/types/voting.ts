// Voting System Types - vote_ prefixed tables
// These types correspond to the vote_ prefixed database tables
// Generated from the voting system migration

export interface VoteAct {
  id: string;
  name: string;
  description?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface VoteActInsert {
  id?: string;
  name: string;
  description?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteActUpdate {
  id?: string;
  name?: string;
  description?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteJudge {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  organization?: string;
  genlink?: string; // Unique secure access link
  notes?: string;
  profile_id?: string; // Link to HR profiles
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface VoteJudgeInsert {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  organization?: string;
  genlink?: string;
  notes?: string;
  profile_id?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteJudgeUpdate {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  title?: string;
  organization?: string;
  genlink?: string;
  notes?: string;
  profile_id?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteJudgeToken {
  id: string;
  judge_id: string;
  token: string;
  expires_at?: string;
  used_at?: string;
  created_at: string;
}

export interface VoteJudgeTokenInsert {
  id?: string;
  judge_id: string;
  token?: string;
  expires_at?: string;
  used_at?: string;
  created_at?: string;
}

export interface VoteJudgeTokenUpdate {
  id?: string;
  judge_id?: string;
  token?: string;
  expires_at?: string;
  used_at?: string;
  created_at?: string;
}

export interface VoteScoringCriteria {
  id: string;
  name: string;
  description?: string;
  min_score: number;
  max_score: number;
  weight: number;
  display_order: number;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface VoteScoringCriteriaInsert {
  id?: string;
  name: string;
  description?: string;
  min_score?: number;
  max_score?: number;
  weight?: number;
  display_order?: number;
  is_active?: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteScoringCriteriaUpdate {
  id?: string;
  name?: string;
  description?: string;
  min_score?: number;
  max_score?: number;
  weight?: number;
  display_order?: number;
  is_active?: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteScore {
  id: string;
  judge_id: string;
  act_id: string;
  score: number; // Total weighted score
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface VoteScoreInsert {
  id?: string;
  judge_id: string;
  act_id: string;
  score: number;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteScoreUpdate {
  id?: string;
  judge_id?: string;
  act_id?: string;
  score?: number;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteDetailedScore {
  id: string;
  judge_id: string;
  act_id: string;
  criteria_id: string;
  score: number;
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface VoteDetailedScoreInsert {
  id?: string;
  judge_id: string;
  act_id: string;
  criteria_id: string;
  score: number;
  notes?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteDetailedScoreUpdate {
  id?: string;
  judge_id?: string;
  act_id?: string;
  criteria_id?: string;
  score?: number;
  notes?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoteVote {
  id: string;
  act_id: string;
  value: number;
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at: string;
}

export interface VoteVoteInsert {
  id?: string;
  act_id: string;
  value?: number;
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at?: string;
}

export interface VoteVoteUpdate {
  id?: string;
  act_id?: string;
  value?: number;
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at?: string;
}

export interface VoteSurveyResponse {
  id: string;
  act_id?: string;
  payload: Record<string, unknown>;
  created_by?: string;
  created_at: string;
}

export interface VoteSurveyResponseInsert {
  id?: string;
  act_id?: string;
  payload: Record<string, unknown>;
  created_by?: string;
  created_at?: string;
}

export interface VoteSurveyResponseUpdate {
  id?: string;
  act_id?: string;
  payload?: Record<string, unknown>;
  created_by?: string;
  created_at?: string;
}

// =====================================================
// COMPOSITE TYPES & RELATIONSHIPS
// =====================================================

// Judge with linked profile information
export interface VoteJudgeWithProfile extends VoteJudge {
  profile?: {
    id: string;
    full_name?: string;
    email?: string;
    role?: string;
  };
}

// Act with scores and judge information
export interface VoteActWithScores extends VoteAct {
  scores?: (VoteScore & {
    judge: VoteJudge;
    detailed_scores?: (VoteDetailedScore & {
      criteria: VoteScoringCriteria;
    })[];
  })[];
  average_score?: number;
  total_votes?: number;
}

// Detailed score with criteria information
export interface VoteDetailedScoreWithCriteria extends VoteDetailedScore {
  criteria: VoteScoringCriteria;
}

// Score summary for leaderboard
export interface VoteActScoreSummary {
  act_id: string;
  act_name: string;
  act_description?: string;
  total_score: number;
  average_score: number;
  judge_count: number;
  detailed_scores: {
    criteria_name: string;
    average_score: number;
    weight: number;
    weighted_average: number;
  }[];
  scores?: {
    // Add this property for compatibility with getDetailedLeaderboard
    judge_name: string;
    score: number;
  }[];
  ranking?: number;
}

// Judge scoring progress
export interface VoteJudgeScoringProgress {
  judge_id: string;
  judge_name: string;
  total_acts: number;
  scored_acts: number;
  completion_percentage: number;
  last_scored_at?: string;
}

// =====================================================
// FORM TYPES
// =====================================================

// Form for creating/editing acts
export interface VoteActForm {
  name: string;
  description?: string;
}

// Form for creating/editing judges
export interface VoteJudgeForm {
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  organization?: string;
  notes?: string;
  profile_id?: string;
  genlink?: string;
}

// Form for scoring criteria
export interface VoteScoringCriteriaForm {
  name: string;
  description?: string;
  min_score: number;
  max_score: number;
  weight: number;
  display_order: number;
  is_active: boolean;
}

// Form for detailed scoring
export interface VoteDetailedScoringForm {
  scores: {
    criteria_id: string;
    score: number;
    notes?: string;
  }[];
}

// =====================================================
// API RESPONSE TYPES
// =====================================================

// API response for acts list
export interface VoteActsResponse {
  data: VoteActWithScores[];
  count: number;
}

// API response for judges list
export interface VoteJudgesResponse {
  data: VoteJudgeWithProfile[];
  count: number;
}

// API response for scoring criteria
export interface VoteScoringCriteriaResponse {
  data: VoteScoringCriteria[];
  count: number;
}

// API response for leaderboard
export interface VoteLeaderboardResponse {
  data: VoteActScoreSummary[];
  last_updated: string;
}

// =====================================================
// CONSTANTS
// =====================================================

// Default scoring criteria (6 criteria system)
export const DEFAULT_SCORING_CRITERIA = [
  {
    name: "Kỹ thuật",
    description: "Đánh giá kỹ thuật biểu diễn",
    min_score: 0,
    max_score: 20,
    weight: 1.0,
    display_order: 1,
  },
  {
    name: "Nghệ thuật",
    description: "Tính nghệ thuật và sáng tạo",
    min_score: 0,
    max_score: 20,
    weight: 1.0,
    display_order: 2,
  },
  {
    name: "Trình bày",
    description: "Khả năng trình bày, thể hiện",
    min_score: 0,
    max_score: 20,
    weight: 1.0,
    display_order: 3,
  },
  {
    name: "Trang phục",
    description: "Trang phục và tạo hình",
    min_score: 0,
    max_score: 10,
    weight: 0.5,
    display_order: 4,
  },
  {
    name: "Âm nhạc",
    description: "Chọn lựa và phối hợp âm nhạc",
    min_score: 0,
    max_score: 15,
    weight: 0.75,
    display_order: 5,
  },
  {
    name: "Tổng thể",
    description: "Ấn tượng tổng thể",
    min_score: 0,
    max_score: 15,
    weight: 0.75,
    display_order: 6,
  },
] as const;

// Score ranges for validation
export const SCORE_RANGES = {
  TECHNIQUE: { min: 0, max: 20 },
  ARTISTIC: { min: 0, max: 20 },
  PRESENTATION: { min: 0, max: 20 },
  COSTUME: { min: 0, max: 10 },
  MUSIC: { min: 0, max: 15 },
  OVERALL: { min: 0, max: 15 },
} as const;

// Maximum possible total score (sum of all max_score * weight)
export const MAX_TOTAL_SCORE = 100;
