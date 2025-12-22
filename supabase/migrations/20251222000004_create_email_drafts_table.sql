-- ===========================================================================
-- 📝 CREATE EMAIL DRAFTS TABLE
-- ===========================================================================
-- Purpose: content persistence for email composition (auto-save)

CREATE TABLE IF NOT EXISTS email_drafts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    draft_key VARCHAR(50) NOT NULL, -- e.g., 'wiki_broadcast', 'candidate_email'
    subject TEXT,
    content TEXT, -- HTML or JSON content
    metadata JSONB DEFAULT '{}'::jsonb, -- Extra data like recipients, attachments
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, draft_key) -- One draft per key per user
);

-- RLS Policies
ALTER TABLE email_drafts ENABLE ROW LEVEL SECURITY;

-- Allow users to manage their own drafts
CREATE POLICY email_drafts_all_policy ON email_drafts
    FOR ALL
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Function to upsert draft
CREATE OR REPLACE FUNCTION save_email_draft(
    p_draft_key VARCHAR,
    p_subject TEXT,
    p_content TEXT,
    p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_draft_id UUID;
BEGIN
    INSERT INTO email_drafts (user_id, draft_key, subject, content, metadata, updated_at)
    VALUES (auth.uid(), p_draft_key, p_subject, p_content, p_metadata, NOW())
    ON CONFLICT (user_id, draft_key)
    DO UPDATE SET
        subject = EXCLUDED.subject,
        content = EXCLUDED.content,
        metadata = COALESCE(email_drafts.metadata, '{}'::jsonb) || EXCLUDED.metadata,
        updated_at = NOW()
    RETURNING id INTO v_draft_id;

    RETURN v_draft_id;
END;
$$;
