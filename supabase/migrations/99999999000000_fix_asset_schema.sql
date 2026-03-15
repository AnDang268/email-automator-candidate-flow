
-- COMPREHENSIVE DATABASE FIX (PART 1: TABLES & POLICIES)
-- Run this block first to fix the 404/400 errors.

-- 1. FIX ASSETS TABLE
DO $$ 
BEGIN
    -- Ensure columns exist in assets
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'location') THEN
        ALTER TABLE public.assets ADD COLUMN location TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'manufacturer') THEN
        ALTER TABLE public.assets ADD COLUMN manufacturer TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'model') THEN
        ALTER TABLE public.assets ADD COLUMN model TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'quantity') THEN
        ALTER TABLE public.assets ADD COLUMN quantity INTEGER DEFAULT 1;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'employee_id') THEN
        ALTER TABLE public.assets ADD COLUMN employee_id UUID;
    END IF;
    -- Columns for warranty triggers
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'days_until_warranty_expiry') THEN
        ALTER TABLE public.assets ADD COLUMN days_until_warranty_expiry INTEGER;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'warranty_alert_status') THEN
        ALTER TABLE public.assets ADD COLUMN warranty_alert_status TEXT DEFAULT 'NONE';
    END IF;
END $$;

-- 2. FIX USER_RESOURCES TABLE (Missing billing_cycle, etc.)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'billing_cycle') THEN
        ALTER TABLE public.user_resources ADD COLUMN billing_cycle TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'next_billing_date') THEN
        ALTER TABLE public.user_resources ADD COLUMN next_billing_date DATE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'purchase_price') THEN
        ALTER TABLE public.user_resources ADD COLUMN purchase_price NUMERIC;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'software_license_id') THEN
        ALTER TABLE public.user_resources ADD COLUMN software_license_id TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'credential_vault_id') THEN
        ALTER TABLE public.user_resources ADD COLUMN credential_vault_id TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'registered_email') THEN
        ALTER TABLE public.user_resources ADD COLUMN registered_email TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'mfa_enabled') THEN
        ALTER TABLE public.user_resources ADD COLUMN mfa_enabled BOOLEAN DEFAULT false;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'mfa_method') THEN
        ALTER TABLE public.user_resources ADD COLUMN mfa_method TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'recovery_contact') THEN
        ALTER TABLE public.user_resources ADD COLUMN recovery_contact TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'invoice_ref') THEN
        ALTER TABLE public.user_resources ADD COLUMN invoice_ref TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'vendor_name') THEN
        ALTER TABLE public.user_resources ADD COLUMN vendor_name TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'receiver_confirmed') THEN
        ALTER TABLE public.user_resources ADD COLUMN receiver_confirmed BOOLEAN DEFAULT false;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'installed_on_asset') THEN
        ALTER TABLE public.user_resources ADD COLUMN installed_on_asset TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'os_environment') THEN
        ALTER TABLE public.user_resources ADD COLUMN os_environment TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'physical_location') THEN
        ALTER TABLE public.user_resources ADD COLUMN physical_location TEXT;
    END IF;
    -- Columns for trigger calculations
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'days_until_expiry') THEN
        ALTER TABLE public.user_resources ADD COLUMN days_until_expiry INTEGER;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'alert_status') THEN
        ALTER TABLE public.user_resources ADD COLUMN alert_status TEXT DEFAULT 'NONE';
    END IF;
END $$;

-- 3. FIX POLICIES (Ensuring access)
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated management assets" ON public.assets;
CREATE POLICY "Allow authenticated management assets" ON public.assets FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated management resources" ON public.user_resources;
CREATE POLICY "Allow authenticated management resources" ON public.user_resources FOR ALL TO authenticated USING (true) WITH CHECK (true);

GRANT ALL ON public.assets TO authenticated;
GRANT ALL ON public.assets TO service_role;
GRANT ALL ON public.user_resources TO authenticated;
GRANT ALL ON public.user_resources TO service_role;

-- 4. FIX TRIGGER FUNCTIONS (Part 2)
-- Copy and run the following block separately if the first one succeeds.

CREATE OR REPLACE FUNCTION calculate_resource_days_until_expiry()
RETURNS TRIGGER AS $func$
BEGIN
    IF NEW.expiry_date IS NOT NULL THEN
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
$func$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_warranty_days_assets()
RETURNS TRIGGER AS $func$
BEGIN
    IF NEW.warranty_end_date IS NOT NULL THEN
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
$func$ LANGUAGE plpgsql;
