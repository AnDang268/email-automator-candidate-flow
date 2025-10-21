-- Fix vote_acts table schema
-- Add missing category column and ensure proper structure

-- Add missing columns to vote_acts if they don't exist
ALTER TABLE vote_acts 
ADD COLUMN IF NOT EXISTS category text,
ADD COLUMN IF NOT EXISTS description text,
ADD COLUMN IF NOT EXISTS performer text,
ADD COLUMN IF NOT EXISTS performance_order integer DEFAULT 1;

-- Update existing acts with default category if null
UPDATE vote_acts 
SET category = 'Performance' 
WHERE category IS NULL;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_vote_acts_category ON vote_acts(category);
CREATE INDEX IF NOT EXISTS idx_vote_acts_performance_order ON vote_acts(performance_order);

-- Add helpful comments
COMMENT ON COLUMN vote_acts.category IS 'Category of the performance (Music, Dance, Drama, etc.)';
COMMENT ON COLUMN vote_acts.description IS 'Detailed description of the act';
COMMENT ON COLUMN vote_acts.performer IS 'Name of the performer or group';
COMMENT ON COLUMN vote_acts.performance_order IS 'Order of performance in the show';