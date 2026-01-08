-- ================================================================
-- Migration: Add Dynamic Maintenance Types
-- ================================================================
-- 1. Remove hardcoded CHECK constraint
-- 2. Insert maintenance types into app_config
-- ================================================================

-- 1. Remove CHECK constraint on maintenance_type
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE constraint_name = 'asset_maintenance_logs_maintenance_type_check'
        AND table_name = 'asset_maintenance_logs'
    ) THEN
        ALTER TABLE asset_maintenance_logs 
        DROP CONSTRAINT asset_maintenance_logs_maintenance_type_check;
    END IF;
END $$;

-- 2. Insert maintenance types into app_config
INSERT INTO public.app_config (key, value, description, created_at, updated_at)
VALUES (
  'maintenance_types_list',
  '{
    "types": [
      { "value": "WARRANTY", "label": "Bảo hành", "color": "bg-purple-100 text-purple-800" },
      { "value": "REPAIR", "label": "Sửa chữa", "color": "bg-red-100 text-red-800" },
      { "value": "MAINTENANCE", "label": "Bảo trì định kỳ", "color": "bg-blue-100 text-blue-800" },
      { "value": "UPGRADE", "label": "Nâng cấp", "color": "bg-green-100 text-green-800" },
      { "value": "INSPECTION", "label": "Kiểm kê / Kiểm tra", "color": "bg-gray-100 text-gray-800" },
      { "value": "DISPOSAL", "label": "Hủy / Thanh lý", "color": "bg-gray-800 text-white" },
      { "value": "LIQUIDATION", "label": "Thanh lý (Bán)", "color": "bg-yellow-100 text-yellow-800" },
      { "value": "LOST", "label": "Báo mất", "color": "bg-orange-100 text-orange-800" },
      { "value": "OTHER", "label": "Khác", "color": "bg-gray-100 text-gray-800" }
    ]
  }'::jsonb,
  'List of asset maintenance types with labels and bad colors',
  now(),
  now()
)
ON CONFLICT (key) DO UPDATE
SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = now();
