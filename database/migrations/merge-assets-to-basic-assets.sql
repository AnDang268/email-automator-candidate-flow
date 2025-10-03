-- Migration: Merge assets table into basic_assets
-- Purpose: Consolidate duplicate asset tables into single source of truth
-- Date: 2025-10-04

-- Step 1: Check data overlap between tables
DO $$
DECLARE
  overlap_count INTEGER;
  assets_count INTEGER;
  basic_assets_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO overlap_count
  FROM assets a
  INNER JOIN basic_assets ba ON a.asset_code = ba.asset_code;

  SELECT COUNT(*) INTO assets_count FROM assets;
  SELECT COUNT(*) INTO basic_assets_count FROM basic_assets;

  RAISE NOTICE '=== Pre-Migration Analysis ===';
  RAISE NOTICE 'Records in assets table: %', assets_count;
  RAISE NOTICE 'Records in basic_assets table: %', basic_assets_count;
  RAISE NOTICE 'Overlapping asset_codes: %', overlap_count;

  IF overlap_count > 0 THEN
    RAISE WARNING 'Found % overlapping asset codes. These will be skipped during migration.', overlap_count;
  END IF;
END $$;

-- Step 2: Migrate data from assets to basic_assets
-- Only migrate records that don't already exist in basic_assets
INSERT INTO basic_assets (
  asset_code,
  asset_name,
  description,
  category,
  department,
  location,
  status,
  condition,
  purchase_date,
  purchase_price,
  manufacturer,
  model,
  serial_number,
  assigned_to,
  tags,
  notes,
  created_at,
  updated_at,
  created_by,
  updated_by
)
SELECT
  a.asset_code,
  a.asset_name,
  a.description,
  a.category::character varying,
  a.department::character varying,
  a.location,
  a.status::character varying,
  a.condition::character varying,
  a.purchase_date,
  a.purchase_price,
  a.manufacturer,
  a.model,
  a.serial_number,

  -- Convert assigned_to from UUID to text (basic_assets uses text)
  CASE
    WHEN a.assigned_to IS NOT NULL THEN
      (SELECT full_name FROM profiles WHERE id = a.assigned_to)
    ELSE NULL
  END as assigned_to,

  a.tags,
  a.notes,
  a.created_at,
  a.updated_at,
  a.created_by,
  a.updated_by
FROM assets a
WHERE NOT EXISTS (
  -- Skip if asset_code already exists in basic_assets
  SELECT 1 FROM basic_assets ba
  WHERE ba.asset_code = a.asset_code
);

-- Step 3: Handle overlapping records - Update basic_assets with data from assets if assets has newer data
UPDATE basic_assets ba
SET
  asset_name = COALESCE(a.asset_name, ba.asset_name),
  description = COALESCE(a.description, ba.description),
  manufacturer = COALESCE(a.manufacturer, ba.manufacturer),
  model = COALESCE(a.model, ba.model),
  serial_number = COALESCE(a.serial_number, ba.serial_number),
  purchase_price = COALESCE(a.purchase_price, ba.purchase_price),
  notes = CASE
    WHEN a.notes IS NOT NULL AND ba.notes IS NOT NULL
      THEN CONCAT(ba.notes, E'\n\n--- Merged from assets table ---\n', a.notes)
    WHEN a.notes IS NOT NULL THEN a.notes
    ELSE ba.notes
  END,
  updated_at = GREATEST(a.updated_at, ba.updated_at),
  updated_by = CASE
    WHEN a.updated_at > ba.updated_at THEN a.updated_by
    ELSE ba.updated_by
  END
FROM assets a
WHERE ba.asset_code = a.asset_code
AND a.updated_at > ba.updated_at;

-- Step 4: Create backup table before dropping
CREATE TABLE IF NOT EXISTS assets_backup_20251004 AS
SELECT * FROM assets;

-- Step 5: Add comment
COMMENT ON TABLE assets_backup_20251004 IS 'Backup of assets table before merging into basic_assets on 2025-10-04';

-- Step 6: Migrate asset_relationships references
-- Update foreign key references from assets to basic_assets
UPDATE asset_relationships ar
SET parent_asset_id = (
  SELECT ba.id FROM basic_assets ba
  WHERE ba.asset_code = (
    SELECT a.asset_code FROM assets a WHERE a.id = ar.parent_asset_id
  )
)
WHERE EXISTS (
  SELECT 1 FROM assets a
  WHERE a.id = ar.parent_asset_id
);

-- Step 7: Report migration results
DO $$
DECLARE
  migrated_count INTEGER;
  updated_count INTEGER;
  backup_count INTEGER;
  final_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO backup_count FROM assets_backup_20251004;
  SELECT COUNT(*) INTO final_count FROM basic_assets;

  -- Count newly migrated records
  SELECT COUNT(*) INTO migrated_count
  FROM assets a
  INNER JOIN basic_assets ba ON a.asset_code = ba.asset_code
  WHERE ba.created_at >= NOW() - INTERVAL '1 minute';

  RAISE NOTICE '=== Migration Summary ===';
  RAISE NOTICE 'Original assets records: %', backup_count;
  RAISE NOTICE 'Final basic_assets records: %', final_count;
  RAISE NOTICE 'Newly migrated records: %', migrated_count;
  RAISE NOTICE 'Backup table created: assets_backup_20251004';
  RAISE NOTICE '';
  RAISE NOTICE 'Migration completed successfully!';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Verify data in basic_assets table';
  RAISE NOTICE '2. Update application code to use basic_assets instead of assets';
  RAISE NOTICE '3. After verification, you can drop the assets table with:';
  RAISE NOTICE '   DROP TABLE assets CASCADE;';
END $$;

-- Step 8: Instructions for dropping original table (Manual step)
-- After verifying the migration is successful, you can drop the original table:
-- DROP TABLE assets CASCADE;
--
-- WARNING: Only run the above command after thorough verification!
-- This will also drop the assets_backup_20251004 table if you want to clean up later.
