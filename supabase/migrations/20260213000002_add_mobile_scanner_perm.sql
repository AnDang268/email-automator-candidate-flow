
-- Ensure mobile_scanner permission module exists
INSERT INTO "permissions" ("code", "name", "description", "level", "parent_id", "metadata")
VALUES (
  'mobile_scanner', 
  'Mobile Scanner', 
  'Quản lý phiếu kiểm kê và quét QR trên mobile', 
  0, 
  NULL, 
  '{"ui_label": "Mobile Scanner", "ui_order": 90}'::jsonb
)
ON CONFLICT ("code") DO UPDATE 
SET "metadata" = '{"ui_label": "Mobile Scanner", "ui_order": 90}'::jsonb;

-- Ensure actions exist (if using granular permissions table structure, though usually actions are implicit or level 1)
-- Assuming typical structure: level 0 = module.
