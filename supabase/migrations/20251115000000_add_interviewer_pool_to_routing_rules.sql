-- Migration: Add interviewer pool assignment to routing rules
-- Purpose: Allow assigning specific interviewers to interview rounds in routing templates

-- Add assigned_interviewer_ids column to interview_routing_rules
-- This allows restricting which interviewers can handle this round
ALTER TABLE interview_routing_rules
ADD COLUMN IF NOT EXISTS assigned_interviewer_ids UUID[] DEFAULT '{}';

-- Add flag to control whether to auto-select from the assigned pool
ALTER TABLE interview_routing_rules
ADD COLUMN IF NOT EXISTS auto_select_from_pool BOOLEAN DEFAULT true;

-- Add comments
COMMENT ON COLUMN interview_routing_rules.assigned_interviewer_ids IS 'Array of company_contacts IDs who are allowed to interview for this round. Empty = use role-based matching.';
COMMENT ON COLUMN interview_routing_rules.auto_select_from_pool IS 'If true, auto-select least busy interviewer from assigned pool. If false, user must manually select.';

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_interview_routing_rules_assigned_interviewers
ON interview_routing_rules USING GIN (assigned_interviewer_ids);
