-- Add budget_item_id to asset_maintenance_logs
ALTER TABLE asset_maintenance_logs ADD COLUMN IF NOT EXISTS budget_item_id UUID REFERENCES budget_items(id) ON DELETE SET NULL;

-- Index for better performance
CREATE INDEX IF NOT EXISTS idx_asset_maintenance_logs_budget_item_id ON asset_maintenance_logs(budget_item_id);

-- Update RLS policies to ensure it works correctly (though the default ones already handle it)
