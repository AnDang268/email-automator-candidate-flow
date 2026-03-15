
-- Unified Asset Table Fix
-- This script safely renames basic_assets to assets and ensures all required columns exist.

DO $$ 
BEGIN
    -- 1. Rename basic_assets to assets if basic_assets exists and assets doesn't
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'basic_assets') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'assets') THEN
        ALTER TABLE public.basic_assets RENAME TO assets;
        RAISE NOTICE 'Renamed basic_assets to assets';
    END IF;

    -- 2. Create assets table if neither exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'assets') THEN
        CREATE TABLE public.assets (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            asset_code TEXT UNIQUE,
            asset_name TEXT NOT NULL,
            category TEXT,
            department TEXT,
            status TEXT DEFAULT 'ACTIVE',
            condition TEXT,
            purchase_date DATE,
            purchase_price NUMERIC,
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        );
        RAISE NOTICE 'Created new assets table';
    END IF;

    -- 3. Add missing columns to assets
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'assets') THEN
        -- employee_id
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'employee_id') THEN
            ALTER TABLE public.assets ADD COLUMN employee_id UUID;
        END IF;
        
        -- quantity
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'quantity') THEN
            ALTER TABLE public.assets ADD COLUMN quantity INTEGER DEFAULT 1;
        END IF;

        -- quantity_allocated
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'quantity_allocated') THEN
            ALTER TABLE public.assets ADD COLUMN quantity_allocated INTEGER DEFAULT 0;
        END IF;

        -- serial_number
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'serial_number') THEN
            ALTER TABLE public.assets ADD COLUMN serial_number TEXT;
        END IF;

        -- warranty_end_date
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'warranty_end_date') THEN
            ALTER TABLE public.assets ADD COLUMN warranty_end_date DATE;
        END IF;

        -- supplier
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'supplier') THEN
            ALTER TABLE public.assets ADD COLUMN supplier TEXT;
        END IF;

        -- current_value
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'current_value') THEN
            ALTER TABLE public.assets ADD COLUMN current_value NUMERIC;
        END IF;

        -- created_by
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'created_by') THEN
            ALTER TABLE public.assets ADD COLUMN created_by UUID;
        END IF;
    END IF;
END $$;

-- 4. Ensure RLS is enabled and policies exist (Outside DO block)
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated select" ON public.assets;
CREATE POLICY "Allow authenticated select" ON public.assets FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated insert" ON public.assets;
CREATE POLICY "Allow authenticated insert" ON public.assets FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated update" ON public.assets;
CREATE POLICY "Allow authenticated update" ON public.assets FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated delete" ON public.assets;
CREATE POLICY "Allow authenticated delete" ON public.assets FOR DELETE TO authenticated USING (true);

-- 5. Grant permissions
GRANT ALL ON public.assets TO authenticated;
GRANT ALL ON public.assets TO service_role;

-- 6. CRITICAL FIX: Fix malformed EXTRACT calls in triggers
-- Trigger on user_resources
CREATE OR REPLACE FUNCTION calculate_resource_days_until_expiry()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.expiry_date IS NOT NULL THEN
        -- Fix: Use direct subtraction for integer result instead of malformed EXTRACT
        NEW.days_until_expiry := NEW.expiry_date - CURRENT_DATE;

        IF NEW.days_until_expiry < 0 THEN
            NEW.alert_status := 'EXPIRED';
            IF NEW.status = 'ACTIVE' THEN NEW.status := 'EXPIRED'; END IF;
        ELSIF NEW.days_until_expiry <= 7 THEN
            NEW.alert_status := 'CRITICAL';
        ELSIF NEW.days_until_expiry <= 30 THEN
            NEW.alert_status := 'WARNING';
        ELSE
            NEW.alert_status := 'NONE';
        END IF;
    ELSE
        NEW.days_until_expiry := NULL;
        NEW.alert_status := 'NONE';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on assets
CREATE OR REPLACE FUNCTION calculate_warranty_days_assets()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.warranty_end_date IS NOT NULL THEN
        -- Fix: Use direct subtraction
        NEW.days_until_warranty_expiry := NEW.warranty_end_date - CURRENT_DATE;

        IF NEW.days_until_warranty_expiry < 0 THEN
            NEW.warranty_alert_status := 'EXPIRED';
        ELSIF NEW.days_until_warranty_expiry <= 30 THEN
            NEW.warranty_alert_status := 'CRITICAL';
        ELSIF NEW.days_until_warranty_expiry <= 90 THEN
            NEW.warranty_alert_status := 'WARNING';
        ELSE
            NEW.warranty_alert_status := 'NONE';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on asset_payments
CREATE OR REPLACE FUNCTION calculate_payment_due_days()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.due_date IS NOT NULL THEN
        -- Fix: Use direct subtraction
        NEW.days_until_due := NEW.due_date - CURRENT_DATE;

        IF NEW.days_until_due < 0 AND NEW.payment_status = 'PENDING' THEN
            NEW.payment_status := 'OVERDUE';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
