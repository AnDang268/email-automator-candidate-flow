-- Fix voting system settings schema
-- Add missing columns that are expected by the application

-- Add missing columns to vote_system_settings
ALTER TABLE vote_system_settings 
ADD COLUMN IF NOT EXISTS max_acts_per_judge integer DEFAULT 10,
ADD COLUMN IF NOT EXISTS scoring_criteria jsonb DEFAULT '{"technical_skill": 40, "creativity": 30, "stage_presence": 30}',
ADD COLUMN IF NOT EXISTS public_results_enabled boolean DEFAULT true;

-- Update the default record with proper values
INSERT INTO vote_system_settings (
    id, 
    contest_name, 
    contest_start_date, 
    contest_end_date, 
    scoring_deadline,
    max_acts_per_judge,
    scoring_criteria,
    public_results_enabled,
    created_at,
    updated_at
) VALUES (
    'default',
    'Cuộc thi tài năng Kiên Thành Tín 2025',
    now() + interval '2 days',
    now() + interval '7 days', 
    now() + interval '9 days',
    10,
    '{"technical_skill": 40, "creativity": 30, "stage_presence": 30}'::jsonb,
    true,
    now(),
    now()
) ON CONFLICT (id) DO UPDATE SET
    max_acts_per_judge = EXCLUDED.max_acts_per_judge,
    scoring_criteria = EXCLUDED.scoring_criteria,
    public_results_enabled = EXCLUDED.public_results_enabled,
    contest_start_date = COALESCE(vote_system_settings.contest_start_date, EXCLUDED.contest_start_date),
    contest_end_date = COALESCE(vote_system_settings.contest_end_date, EXCLUDED.contest_end_date),
    scoring_deadline = COALESCE(vote_system_settings.scoring_deadline, EXCLUDED.scoring_deadline),
    updated_at = now();

-- Add comments for the new columns
COMMENT ON COLUMN vote_system_settings.max_acts_per_judge IS 'Maximum number of acts each judge can evaluate';
COMMENT ON COLUMN vote_system_settings.scoring_criteria IS 'JSON object defining scoring criteria and their weights';
COMMENT ON COLUMN vote_system_settings.public_results_enabled IS 'Whether voting results are publicly visible';