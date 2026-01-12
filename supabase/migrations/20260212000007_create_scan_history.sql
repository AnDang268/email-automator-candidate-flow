-- Create scan_history table for Inventory Checking (Stocktake)
CREATE TABLE IF NOT EXISTS public.scan_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    warehouse TEXT,
    sku TEXT,
    product_name TEXT,
    lot_no TEXT,
    scan_qty INTEGER DEFAULT 1,
    note TEXT,
    raw_content TEXT
);

-- RLS
ALTER TABLE public.scan_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for authenticated users" ON public.scan_history
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert access for authenticated users" ON public.scan_history
    FOR INSERT TO authenticated WITH CHECK (true);

-- Add Permission for Report Page
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'warehouse_report') THEN
        INSERT INTO permissions (code, name, description, level, module, is_active, metadata)
        VALUES ('warehouse_report', 'Báo cáo Kiểm Kho', 'Xem lịch sử và tổng hợp kiểm kho', 0, 'warehouse_report', true, 
        jsonb_build_object(
            'menu_group', 'Tiện ích',
            'menu_url', '/warehouse-report',
            'menu_icon', 'ClipboardList',
            'ui_order', 4
        ));
    END IF;
END $$;

-- Update function to ensure it picks up the new item (should be automatic due to generic query, but good to know)
-- The existing get_user_sidebar_menu uses dynamic query on 'Tiện ích' group, so it should just work.

-- Grant permission to super_admin
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT r.id, p.id, true
FROM roles r, permissions p
WHERE r.code = 'super_admin' 
AND p.code = 'warehouse_report'
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role_id = r.id AND rp.permission_id = p.id
);
