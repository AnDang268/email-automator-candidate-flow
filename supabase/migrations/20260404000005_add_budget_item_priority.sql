-- Add priority column to budget_items table
ALTER TABLE budget_items ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 0;

-- Optionally, set a default for existing items if 0 isn't desired, but 0 is usually fine for top priority.
-- We can also add a comment
COMMENT ON COLUMN budget_items.priority IS 'Priority of the budget item (smaller numbers appear first)';
