-- Migration: Add voting system settings table
-- This table stores global configuration for the voting system

CREATE TABLE vote_system_settings (
    id text PRIMARY KEY DEFAULT 'default',
    contest_name text NOT NULL DEFAULT 'Cuộc thi tài năng',
    contest_description text,
    contest_start_date timestamptz,
    contest_end_date timestamptz,
    scoring_deadline timestamptz,
    allow_judge_comments boolean NOT NULL DEFAULT true,
    show_partial_results boolean NOT NULL DEFAULT false,
    require_all_criteria boolean NOT NULL DEFAULT true,
    auto_send_reminders boolean NOT NULL DEFAULT true,
    reminder_frequency_hours integer NOT NULL DEFAULT 24 CHECK (reminder_frequency_hours > 0 AND reminder_frequency_hours <= 168),
    max_score_per_criteria integer NOT NULL DEFAULT 20 CHECK (max_score_per_criteria > 0 AND max_score_per_criteria <= 100),
    email_notifications_enabled boolean NOT NULL DEFAULT true,
    public_results_enabled boolean NOT NULL DEFAULT true,
    judge_can_edit_scores boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS Policy for vote_system_settings
ALTER TABLE vote_system_settings ENABLE ROW LEVEL SECURITY;

-- Admin users can read/write settings
CREATE POLICY "Admin users can manage voting settings" ON vote_system_settings
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

-- All authenticated users can read settings (for public access control)
CREATE POLICY "All users can read voting settings" ON vote_system_settings
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Insert default settings
INSERT INTO vote_system_settings (id) VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_vote_system_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_vote_system_settings_updated_at_trigger
    BEFORE UPDATE ON vote_system_settings
    FOR EACH ROW EXECUTE FUNCTION update_vote_system_settings_updated_at();

-- Add helpful comments
COMMENT ON TABLE vote_system_settings IS 'Global configuration settings for the voting system';
COMMENT ON COLUMN vote_system_settings.contest_name IS 'Display name of the contest';
COMMENT ON COLUMN vote_system_settings.reminder_frequency_hours IS 'How often to send reminder emails (hours)';
COMMENT ON COLUMN vote_system_settings.max_score_per_criteria IS 'Maximum score allowed per scoring criteria';