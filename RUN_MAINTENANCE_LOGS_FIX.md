# Fix Maintenance History Error (404)

The error "Failed to load resource: the server responded with a status of 404" for `asset_maintenance_logs` indicates that the table does not exist in your Supabase database.

To fix this, you need to apply the migration that creates this table.

## Option 1: limit Script (Recommended)

1. Open your terminal in VS Code.
2. Run the following command:
   ```powershell
   .\apply_maintenance_logs_migration.ps1
   ```
3. Follow the on-screen prompts to copy the SQL and paste it into the Supabase SQL Editor.

## Option 2: Manual SQL Execution

If you prefer to do it manually, here is the SQL code you need to run in the [Supabase SQL Editor](https://supabase.com/dashboard/project/_/sql):

```sql
-- Create asset_maintenance_logs table
CREATE TABLE IF NOT EXISTS asset_maintenance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    maintenance_date DATE NOT NULL DEFAULT CURRENT_DATE,
    maintenance_type VARCHAR(50) NOT NULL CHECK (maintenance_type IN (
        'REPAIR',           -- Sửa chữa
        'MAINTENANCE',      -- Bảo trì định kỳ
        'UPGRADE',          -- Nâng cấp
        'INSPECTION',       -- Tự kiểm tra / Kiểm kê
        'DISPOSAL',         -- Hủy / Thanh lý
        'LIQUIDATION',      -- Thanh lý (bán lại)
        'LOST',             -- Báo mất
        'OTHER'             -- Khác
    )),
    cost DECIMAL(15, 2) DEFAULT 0,
    performed_by VARCHAR(255), -- Vendor name or Internal Staff name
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

-- Enable RLS
ALTER TABLE asset_maintenance_logs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Enable read access for authenticated users" ON asset_maintenance_logs
    FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert access for authenticated users" ON asset_maintenance_logs
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update access for authenticated users" ON asset_maintenance_logs
    FOR UPDATE
    USING (auth.role() = 'authenticated');

CREATE POLICY "Enable delete access for authenticated users" ON asset_maintenance_logs
    FOR DELETE
    USING (auth.role() = 'authenticated');

-- Indexes
CREATE INDEX IF NOT EXISTS idx_asset_maintenance_logs_asset_id ON asset_maintenance_logs(asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_maintenance_logs_date ON asset_maintenance_logs(maintenance_date);
```

## Verification

After running the SQL:
1. Refresh your application.
2. Open the "Lịch sử bảo trì & sửa chữa" dialog again.
3. The error should be gone, and you should be able to add new maintenance logs.
