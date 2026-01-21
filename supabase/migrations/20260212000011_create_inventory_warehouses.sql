-- Create inventory_warehouses table
CREATE TABLE IF NOT EXISTS public.inventory_warehouses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    address TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.inventory_warehouses ENABLE ROW LEVEL SECURITY;

-- Create Policies
-- Read: Authenticated users can read active warehouses
CREATE POLICY "Enable read access for authenticated users" ON public.inventory_warehouses
    FOR SELECT TO authenticated
    USING (true);

-- Write: Only Admins can modify (Super Admin, HR Admin)
-- Using existing admin check pattern or role_permissions if needed. 
-- For simplicity/safety in this context, we usually rely on specific permissions.
-- But for now, we'll allow read-only for most, writes for admins if we add a management UI later.
-- We can add a policy for system_admin later if needed.

-- Seed specific initial data
INSERT INTO public.inventory_warehouses (code, name)
VALUES 
    ('KHO_TONG', 'Kho Tổng'),
    ('KHO_SX', 'Kho Sản Xuất'),
    ('KHO_BH', 'Kho Bảo Hành')
ON CONFLICT (code) DO NOTHING;

-- Grant permissions
GRANT SELECT ON public.inventory_warehouses TO authenticated;
GRANT ALL ON public.inventory_warehouses TO service_role;
