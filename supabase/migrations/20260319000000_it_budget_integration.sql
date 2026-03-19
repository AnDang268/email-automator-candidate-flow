-- Migration for IT Budget Integration
-- Date: 2026-03-19

-- 1. Create budget_items table
CREATE TABLE IF NOT EXISTS public.budget_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    year INTEGER NOT NULL,
    category TEXT NOT NULL, -- 'Định phí', 'Biến phí', 'Đầu tư', 'Đào tạo', 'Vendor'
    name TEXT NOT NULL,
    planned_amount BIGINT DEFAULT 0,
    actual_spent BIGINT DEFAULT 0,
    status TEXT DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED'
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;

-- Add RLS Policies
CREATE POLICY "Allow authenticated users to read budget_items" 
ON public.budget_items FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Allow admins to manage budget_items" 
ON public.budget_items FOR ALL 
TO authenticated 
USING (
    (SELECT role_code FROM profiles WHERE id = auth.uid()) IN ('super_admin', 'hr_admin')
);

-- 2. Add budget_item_id to purchase_requests
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'purchase_requests' AND column_name = 'budget_item_id'
    ) THEN 
        ALTER TABLE public.purchase_requests ADD COLUMN budget_item_id UUID REFERENCES public.budget_items(id);
    END IF;
END $$;

-- 3. Seed initial 2026 data (based on HTML document)
INSERT INTO public.budget_items (year, category, name, planned_amount, status, note)
VALUES 
(2026, 'Định phí', 'Lương & Phúc lợi IT', 1200000000, 'APPROVED', 'Phòng IT 5 nhân sự'),
(2026, 'Biến phí', 'Internet & Cloud Services', 150000000, 'APPROVED', 'AWS, Azure, Internet Viettel'),
(2026, 'Đầu tư', 'Laptop cho nhân viên mới (Batch 1)', 240000000, 'APPROVED', '8 máy Thinkpad T14'),
(2026, 'Đầu tư', 'Nâng cấp Server Rack', 180000000, 'PENDING', 'Thay thế server cũ 5 năm'),
(2026, 'Đào tạo', 'Chứng chỉ AWS/Security', 60000000, 'APPROVED', 'Cho 2 nhân sự'),
(2026, 'Vendor', 'Bảo trì Phần mềm ERP', 200000000, 'APPROVED', 'Hợp đồng năm 2026');

-- 4. Create a function to update actual_spent from purchase_requests
CREATE OR REPLACE FUNCTION update_budget_spent()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the Budget Item associated with the NEW record
    IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') AND NEW.budget_item_id IS NOT NULL THEN
        UPDATE public.budget_items
        SET actual_spent = (
            SELECT COALESCE(SUM(total_estimated_cost), 0)
            FROM public.purchase_requests
            WHERE budget_item_id = NEW.budget_item_id AND status = 'PURCHASED'
        )
        WHERE id = NEW.budget_item_id;
    END IF;

    -- Update the Budget Item associated with the OLD record (if it changed or was deleted)
    IF (TG_OP = 'DELETE' OR TG_OP = 'UPDATE') AND OLD.budget_item_id IS NOT NULL THEN
        -- If it was an update and budget_item_id didn't change, we already handled it above
        IF TG_OP = 'DELETE' OR (TG_OP = 'UPDATE' AND OLD.budget_item_id <> COALESCE(NEW.budget_item_id, '00000000-0000-0000-0000-000000000000'::uuid)) THEN
            UPDATE public.budget_items
            SET actual_spent = (
                SELECT COALESCE(SUM(total_estimated_cost), 0)
                FROM public.purchase_requests
                WHERE budget_item_id = OLD.budget_item_id AND status = 'PURCHASED'
            )
            WHERE id = OLD.budget_item_id;
        END IF;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Trigger for purchase_requests
DROP TRIGGER IF EXISTS tr_update_budget_spent ON public.purchase_requests;
CREATE TRIGGER tr_update_budget_spent
AFTER INSERT OR UPDATE OR DELETE ON public.purchase_requests
FOR EACH ROW
EXECUTE FUNCTION update_budget_spent();
