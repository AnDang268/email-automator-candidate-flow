-- Add Voting System with vote_ prefix for HR Integration
-- This migration adds the Vote Show functionality while maintaining separation from HR tables
-- All tables use vote_ prefix to avoid conflicts with existing HR schema

-- =====================================================
-- CORE VOTING TABLES
-- =====================================================

-- Performance/Act management (tiết mục)
CREATE TABLE vote_acts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Judge management with HR integration
CREATE TABLE vote_judges (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    email text,
    phone text,
    title text,
    organization text,
    genlink text UNIQUE, -- Secure judge access links (original Vote Show feature)
    notes text,
    profile_id uuid REFERENCES profiles(id), -- Link to HR user profiles
    created_by uuid DEFAULT auth.uid(),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Secure judge access tokens (original Vote Show authentication)
CREATE TABLE vote_judge_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    judge_id uuid REFERENCES vote_judges(id) ON DELETE CASCADE,
    token text UNIQUE DEFAULT gen_random_uuid()::text,
    expires_at timestamptz,
    used_at timestamptz,
    created_at timestamptz DEFAULT now()
);

-- Scoring criteria (6 criteria system from Vote Show)
CREATE TABLE vote_scoring_criteria (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    min_score integer DEFAULT 0,
    max_score integer DEFAULT 20,
    weight numeric DEFAULT 1.0,
    display_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- =====================================================
-- SCORING TABLES
-- =====================================================

-- Overall scores (simplified total score)
CREATE TABLE vote_scores (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    judge_id uuid REFERENCES vote_judges(id) ON DELETE CASCADE,
    act_id uuid REFERENCES vote_acts(id) ON DELETE CASCADE,
    score numeric NOT NULL, -- Total weighted score
    created_by uuid DEFAULT auth.uid(),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE(judge_id, act_id) -- Each judge can only score an act once
);

-- Detailed scoring by criteria (individual criteria scores)
CREATE TABLE vote_detailed_scores (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    judge_id uuid REFERENCES vote_judges(id) ON DELETE CASCADE,
    act_id uuid REFERENCES vote_acts(id) ON DELETE CASCADE,
    criteria_id uuid REFERENCES vote_scoring_criteria(id) ON DELETE CASCADE,
    score numeric NOT NULL,
    notes text,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE(judge_id, act_id, criteria_id) -- Each judge scores each criteria once per act
);

-- =====================================================
-- SUPPORTING TABLES
-- =====================================================

-- Public voting (optional feature from Vote Show)
CREATE TABLE vote_votes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    act_id uuid REFERENCES vote_acts(id) ON DELETE CASCADE,
    value integer DEFAULT 1,
    metadata jsonb,
    created_by uuid DEFAULT auth.uid(), -- Can be null for anonymous votes
    created_at timestamptz DEFAULT now()
);

-- Survey responses (feedback system)
CREATE TABLE vote_survey_responses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    act_id uuid REFERENCES vote_acts(id) ON DELETE CASCADE,
    payload jsonb NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamptz DEFAULT now()
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Performance indexes for common queries
CREATE INDEX idx_vote_acts_created_by ON vote_acts(created_by);
CREATE INDEX idx_vote_acts_created_at ON vote_acts(created_at);

CREATE INDEX idx_vote_judges_created_by ON vote_judges(created_by);
CREATE INDEX idx_vote_judges_profile_id ON vote_judges(profile_id);
CREATE INDEX idx_vote_judges_genlink ON vote_judges(genlink) WHERE genlink IS NOT NULL;

CREATE INDEX idx_vote_scores_judge_id ON vote_scores(judge_id);
CREATE INDEX idx_vote_scores_act_id ON vote_scores(act_id);
CREATE INDEX idx_vote_scores_composite ON vote_scores(judge_id, act_id);

CREATE INDEX idx_vote_detailed_scores_judge_act ON vote_detailed_scores(judge_id, act_id);
CREATE INDEX idx_vote_detailed_scores_criteria ON vote_detailed_scores(criteria_id);

CREATE INDEX idx_vote_votes_act_id ON vote_votes(act_id);
CREATE INDEX idx_vote_votes_created_at ON vote_votes(created_at);

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all voting tables
ALTER TABLE vote_acts ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_judges ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_judge_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_scoring_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_detailed_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_survey_responses ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- ACTS POLICIES
-- =====================================================

-- Users can manage their own acts
CREATE POLICY "Users can manage their own acts" ON vote_acts
    FOR ALL USING (created_by = auth.uid());

-- Admin users can manage all acts
CREATE POLICY "Admin users can manage all acts" ON vote_acts
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Public can view acts (for public results)
CREATE POLICY "Public can view acts" ON vote_acts
    FOR SELECT USING (true);

-- =====================================================
-- JUDGES POLICIES
-- =====================================================

-- Users can manage their own judges
CREATE POLICY "Users can manage their own judges" ON vote_judges
    FOR ALL USING (created_by = auth.uid());

-- Admin users can manage all judges
CREATE POLICY "Admin users can manage all judges" ON vote_judges
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Linked profile users can view their judge record
CREATE POLICY "Profile users can view their judge record" ON vote_judges
    FOR SELECT USING (profile_id = auth.uid());

-- Public can view judges (for genlink access)
CREATE POLICY "Public can view judges" ON vote_judges
    FOR SELECT USING (true);

-- =====================================================
-- JUDGE TOKENS POLICIES  
-- =====================================================

-- System can manage judge tokens
CREATE POLICY "System can manage judge tokens" ON vote_judge_tokens
    FOR ALL USING (true);

-- =====================================================
-- SCORING CRITERIA POLICIES
-- =====================================================

-- Users can manage their own criteria
CREATE POLICY "Users can manage their own criteria" ON vote_scoring_criteria
    FOR ALL USING (created_by = auth.uid());

-- Admin users can manage all criteria
CREATE POLICY "Admin users can manage all criteria" ON vote_scoring_criteria
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Public can view active criteria
CREATE POLICY "Public can view active criteria" ON vote_scoring_criteria
    FOR SELECT USING (is_active = true);

-- =====================================================
-- SCORES POLICIES
-- =====================================================

-- Judges can submit scores for their assignments (via profile_id link)
CREATE POLICY "Judges can submit scores via profile link" ON vote_scores
    FOR INSERT WITH CHECK (
        judge_id IN (
            SELECT id FROM vote_judges 
            WHERE profile_id = auth.uid()
        )
    );

-- Judges can update their own scores
CREATE POLICY "Judges can update their own scores" ON vote_scores
    FOR UPDATE USING (
        judge_id IN (
            SELECT id FROM vote_judges 
            WHERE profile_id = auth.uid()
        )
    );

-- Judges can view their own scores
CREATE POLICY "Judges can view their own scores" ON vote_scores
    FOR SELECT USING (
        judge_id IN (
            SELECT id FROM vote_judges 
            WHERE profile_id = auth.uid()
        )
    );

-- Admin users can manage all scores
CREATE POLICY "Admin users can manage all scores" ON vote_scores
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Public can view scores (for results)
CREATE POLICY "Public can view scores" ON vote_scores
    FOR SELECT USING (true);

-- =====================================================
-- DETAILED SCORES POLICIES
-- =====================================================

-- Same pattern as scores table
CREATE POLICY "Judges can submit detailed scores via profile link" ON vote_detailed_scores
    FOR INSERT WITH CHECK (
        judge_id IN (
            SELECT id FROM vote_judges 
            WHERE profile_id = auth.uid()
        )
    );

CREATE POLICY "Judges can update their own detailed scores" ON vote_detailed_scores
    FOR UPDATE USING (
        judge_id IN (
            SELECT id FROM vote_judges 
            WHERE profile_id = auth.uid()
        )
    );

CREATE POLICY "Judges can view their own detailed scores" ON vote_detailed_scores
    FOR SELECT USING (
        judge_id IN (
            SELECT id FROM vote_judges 
            WHERE profile_id = auth.uid()
        )
    );

CREATE POLICY "Admin users can manage all detailed scores" ON vote_detailed_scores
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

CREATE POLICY "Public can view detailed scores" ON vote_detailed_scores
    FOR SELECT USING (true);

-- =====================================================
-- PUBLIC VOTES POLICIES
-- =====================================================

-- Anyone can submit public votes
CREATE POLICY "Anyone can submit public votes" ON vote_votes
    FOR INSERT WITH CHECK (true);

-- Public can view votes
CREATE POLICY "Public can view votes" ON vote_votes
    FOR SELECT USING (true);

-- =====================================================
-- SURVEY RESPONSES POLICIES
-- =====================================================

-- Anyone can submit survey responses
CREATE POLICY "Anyone can submit surveys" ON vote_survey_responses
    FOR INSERT WITH CHECK (true);

-- Admin users can view all survey responses
CREATE POLICY "Admin users can view all surveys" ON vote_survey_responses
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- =====================================================
-- FUNCTIONS FOR AUTOMATIC SCORE CALCULATION
-- =====================================================

-- Function to calculate total weighted score from detailed scores
CREATE OR REPLACE FUNCTION calculate_weighted_score(judge_uuid uuid, act_uuid uuid)
RETURNS numeric AS $$
DECLARE
    total_score numeric := 0;
BEGIN
    SELECT COALESCE(SUM(ds.score * sc.weight), 0)
    INTO total_score
    FROM vote_detailed_scores ds
    JOIN vote_scoring_criteria sc ON ds.criteria_id = sc.id
    WHERE ds.judge_id = judge_uuid 
      AND ds.act_id = act_uuid
      AND sc.is_active = true;
    
    RETURN total_score;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically update total score when detailed scores change
CREATE OR REPLACE FUNCTION update_total_score()
RETURNS trigger AS $$
BEGIN
    -- Insert or update the total score
    INSERT INTO vote_scores (judge_id, act_id, score, created_by)
    VALUES (
        COALESCE(NEW.judge_id, OLD.judge_id),
        COALESCE(NEW.act_id, OLD.act_id), 
        calculate_weighted_score(
            COALESCE(NEW.judge_id, OLD.judge_id),
            COALESCE(NEW.act_id, OLD.act_id)
        ),
        auth.uid()
    )
    ON CONFLICT (judge_id, act_id) 
    DO UPDATE SET 
        score = calculate_weighted_score(
            COALESCE(NEW.judge_id, OLD.judge_id),
            COALESCE(NEW.act_id, OLD.act_id)
        ),
        updated_at = now();
        
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for automatic score calculation
CREATE TRIGGER trigger_update_total_score_on_detailed_insert
    AFTER INSERT ON vote_detailed_scores
    FOR EACH ROW EXECUTE FUNCTION update_total_score();

CREATE TRIGGER trigger_update_total_score_on_detailed_update
    AFTER UPDATE ON vote_detailed_scores
    FOR EACH ROW EXECUTE FUNCTION update_total_score();

CREATE TRIGGER trigger_update_total_score_on_detailed_delete
    AFTER DELETE ON vote_detailed_scores
    FOR EACH ROW EXECUTE FUNCTION update_total_score();

-- =====================================================
-- DEFAULT SCORING CRITERIA
-- =====================================================

-- Insert default 6 scoring criteria (typical for Vietnamese talent shows)
INSERT INTO vote_scoring_criteria (name, description, min_score, max_score, weight, display_order, is_active) VALUES
('Kỹ thuật', 'Đánh giá kỹ thuật biểu diễn', 0, 20, 1.0, 1, true),
('Nghệ thuật', 'Tính nghệ thuật và sáng tạo', 0, 20, 1.0, 2, true),  
('Trình bày', 'Khả năng trình bày, thể hiện', 0, 20, 1.0, 3, true),
('Trang phục', 'Trang phục và tạo hình', 0, 10, 0.5, 4, true),
('Âm nhạc', 'Chọn lựa và phối hợp âm nhạc', 0, 15, 0.75, 5, true),
('Tổng thể', 'Ấn tượng tổng thể', 0, 15, 0.75, 6, true);

-- =====================================================
-- COMMENTS
-- =====================================================

-- Add table comments for documentation
COMMENT ON TABLE vote_acts IS 'Quản lý các tiết mục/performance trong hệ thống voting';
COMMENT ON TABLE vote_judges IS 'Quản lý giám khảo với tích hợp HR system';
COMMENT ON TABLE vote_judge_tokens IS 'Token bảo mật cho truy cập giám khảo';
COMMENT ON TABLE vote_scoring_criteria IS 'Tiêu chí chấm điểm (6 tiêu chí)';
COMMENT ON TABLE vote_scores IS 'Tổng điểm của từng giám khảo cho từng tiết mục';
COMMENT ON TABLE vote_detailed_scores IS 'Điểm chi tiết theo từng tiêu chí';
COMMENT ON TABLE vote_votes IS 'Bình chọn công khai (tùy chọn)';
COMMENT ON TABLE vote_survey_responses IS 'Phản hồi và khảo sát';