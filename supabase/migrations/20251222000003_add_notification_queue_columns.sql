-- Add missing columns to notification_queue table
-- These columns are referenced by broadcast_wiki_post and other newer functions

-- 1. Add created_by (referenced in broadcast_wiki_post)
ALTER TABLE notification_queue 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- 2. Add subject and body_html (referenced in broadcast_wiki_post and scheduled email worker)
ALTER TABLE notification_queue 
ADD COLUMN IF NOT EXISTS subject TEXT;

ALTER TABLE notification_queue 
ADD COLUMN IF NOT EXISTS body_html TEXT;

-- 3. Add plain text body support if missing
ALTER TABLE notification_queue 
ADD COLUMN IF NOT EXISTS body_text TEXT;

-- 4. Add attachments array support
ALTER TABLE notification_queue 
ADD COLUMN IF NOT EXISTS attachments TEXT[];
