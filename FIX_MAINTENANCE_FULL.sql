-- ================================================================
-- COMPLETE FIX FOR ASSET MAINTENANCE LOGS
-- ================================================================
-- Run this entire script in the Supabase SQL Editor to fix the 404 error.
-- ================================================================

-- 1. Create the asset_maintenance_logs table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS asset_maintenance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    maintenance_date DATE NOT NULL DEFAULT CURRENT_DATE,
    maintenance_type VARCHAR(50) NOT NULL, -- Removed CHECK constraint to allow dynamic types
    cost DECIMAL(15, 2) DEFAULT 0,
    performed_by VARCHAR(255),
    notes TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'COMPLETED' CHECK (status IN (
        'SCHEDULED',        -- Lên lịch
        'IN_PROGRESS',      -- Đang thực hiện
        'COMPLETED',        -- Đã hoàn thành
        'CANCELLED'         -- Đã hủy
    )),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- 2. Enable RLS (Security)
ALTER TABLE asset_maintenance_logs ENABLE ROW LEVEL SECURITY;

-- 3. Create Access Policies (if they don't exist)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'asset_maintenance_logs' AND policyname = 'Enable read access for authenticated users') THEN
        CREATE POLICY "Enable read access for authenticated users" ON asset_maintenance_logs FOR SELECT USING (auth.role() = 'authenticated');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'asset_maintenance_logs' AND policyname = 'Enable insert access for authenticated users') THEN
        CREATE POLICY "Enable insert access for authenticated users" ON asset_maintenance_logs FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'asset_maintenance_logs' AND policyname = 'Enable update access for authenticated users') THEN
        CREATE POLICY "Enable update access for authenticated users" ON asset_maintenance_logs FOR UPDATE USING (auth.role() = 'authenticated');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'asset_maintenance_logs' AND policyname = 'Enable delete access for authenticated users') THEN
        CREATE POLICY "Enable delete access for authenticated users" ON asset_maintenance_logs FOR DELETE USING (auth.role() = 'authenticated');
    END IF;
END $$;

-- 4. Create Indexes
CREATE INDEX IF NOT EXISTS idx_asset_maintenance_logs_asset_id ON asset_maintenance_logs(asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_maintenance_logs_date ON asset_maintenance_logs(maintenance_date);

-- 5. Insert/Update Maintenance Types configuration (Dynamic List)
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
  'List of asset maintenance types with labels',
  now(),
  now()
)
ON CONFLICT (key) DO UPDATE
SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = now();

-- 6. Verify result
SELECT 'Success' as status, count(*) as tables_count FROM information_schema.tables WHERE table_name = 'asset_maintenance_logs';
