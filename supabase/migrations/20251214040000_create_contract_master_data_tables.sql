-- Create master data tables for Contract Management System
-- These tables store dropdown options and configurations

-- 1. Contract Types Table
CREATE TABLE IF NOT EXISTS contract_types (
    value TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    icon TEXT DEFAULT '📄',
    color TEXT DEFAULT 'bg-gray-100 text-gray-800',
    active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default contract types
INSERT INTO contract_types (value, label, icon, color, active, sort_order) VALUES
    ('PURCHASE', 'Mua sắm', '🛒', 'bg-blue-100 text-blue-800', true, 1),
    ('SERVICE', 'Dịch vụ', '🔧', 'bg-green-100 text-green-800', true, 2),
    ('MAINTENANCE', 'Bảo trì', '⚡', 'bg-yellow-100 text-yellow-800', true, 3),
    ('LEASE', 'Thuê', '🏠', 'bg-purple-100 text-purple-800', true, 4),
    ('SUPPORT', 'Hỗ trợ', '🎧', 'bg-indigo-100 text-indigo-800', true, 5),
    ('OTHER', 'Khác', '📁', 'bg-gray-100 text-gray-800', true, 6)
ON CONFLICT (value) DO NOTHING;

-- 2. Contract Statuses Table
CREATE TABLE IF NOT EXISTS contract_statuses (
    value TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    color TEXT DEFAULT 'bg-gray-100 text-gray-800',
    icon TEXT DEFAULT '📝',
    active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default contract statuses
INSERT INTO contract_statuses (value, label, color, icon, active, sort_order) VALUES
    ('DRAFT', 'Nháp', 'bg-gray-100 text-gray-800', '📝', true, 1),
    ('ACTIVE', 'Đang hiệu lực', 'bg-green-100 text-green-800', '✅', true, 2),
    ('EXPIRED', 'Hết hạn', 'bg-red-100 text-red-800', '⏰', true, 3),
    ('CANCELLED', 'Đã hủy', 'bg-red-100 text-red-800', '❌', true, 4),
    ('COMPLETED', 'Hoàn thành', 'bg-blue-100 text-blue-800', '🎯', true, 5)
ON CONFLICT (value) DO NOTHING;

-- 3. Payment Schedules Table
CREATE TABLE IF NOT EXISTS payment_schedules (
    value TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    icon TEXT DEFAULT '💰',
    active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default payment schedules
INSERT INTO payment_schedules (value, label, icon, active, sort_order) VALUES
    ('MONTHLY', 'Hàng tháng', '📅', true, 1),
    ('QUARTERLY', 'Hàng quý', '📊', true, 2),
    ('BIANNUALLY', 'Nửa năm', '📆', true, 3),
    ('ANNUALLY', 'Hàng năm', '🗓️', true, 4),
    ('ONE_TIME', 'Một lần', '💵', true, 5),
    ('MILESTONE', 'Theo mốc', '🎯', true, 6)
ON CONFLICT (value) DO NOTHING;

-- 4. Currencies Table
CREATE TABLE IF NOT EXISTS currencies (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    symbol TEXT NOT NULL,
    active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default currencies
INSERT INTO currencies (code, name, symbol, active, sort_order) VALUES
    ('VND', 'Việt Nam Đồng', '₫', true, 1),
    ('USD', 'US Dollar', '$', true, 2),
    ('EUR', 'Euro', '€', true, 3),
    ('JPY', 'Japanese Yen', '¥', true, 4),
    ('GBP', 'British Pound', '£', true, 5)
ON CONFLICT (code) DO NOTHING;

-- 5. Fix Departments Table (if needed)
-- Check if departments table exists and add missing columns
DO $$
BEGIN
    -- Create table if it doesn't exist (minimal columns)
    CREATE TABLE IF NOT EXISTS departments (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL
    );

    -- Add active column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'departments' AND column_name = 'active'
    ) THEN
        ALTER TABLE departments ADD COLUMN active BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added active column to departments table';
    END IF;

    -- Add sort_order column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'departments' AND column_name = 'sort_order'
    ) THEN
        ALTER TABLE departments ADD COLUMN sort_order INTEGER DEFAULT 0;
        RAISE NOTICE 'Added sort_order column to departments table';
    END IF;

    -- Add manager_email column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'departments' AND column_name = 'manager_email'
    ) THEN
        ALTER TABLE departments ADD COLUMN manager_email TEXT;
        RAISE NOTICE 'Added manager_email column to departments table';
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'departments' AND column_name = 'created_at'
    ) THEN
        ALTER TABLE departments ADD COLUMN created_at TIMESTAMPTZ DEFAULT now();
        RAISE NOTICE 'Added created_at column to departments table';
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'departments' AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE departments ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
        RAISE NOTICE 'Added updated_at column to departments table';
    END IF;
END $$;

-- Insert default departments if they don't exist (only code and name required)
INSERT INTO departments (code, name) VALUES
    ('IT', 'IT Department'),
    ('HR', 'Human Resources'),
    ('FINANCE', 'Finance'),
    ('SALES', 'Sales'),
    ('MARKETING', 'Marketing'),
    ('OPERATIONS', 'Operations'),
    ('ADMIN', 'Administration')
ON CONFLICT (code) DO NOTHING;

-- Enable RLS on all tables
ALTER TABLE contract_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE currencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (allow read for authenticated users, write for admins)
-- Wrap in DO blocks to avoid conflicts

-- Contract Types
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contract_types' AND policyname = 'Allow read contract_types') THEN
        CREATE POLICY "Allow read contract_types" ON contract_types FOR SELECT TO authenticated USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contract_types' AND policyname = 'Allow admin manage contract_types') THEN
        CREATE POLICY "Allow admin manage contract_types" ON contract_types FOR ALL TO authenticated
            USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
            WITH CHECK (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin');
    END IF;
END $$;

-- Contract Statuses
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contract_statuses' AND policyname = 'Allow read contract_statuses') THEN
        CREATE POLICY "Allow read contract_statuses" ON contract_statuses FOR SELECT TO authenticated USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contract_statuses' AND policyname = 'Allow admin manage contract_statuses') THEN
        CREATE POLICY "Allow admin manage contract_statuses" ON contract_statuses FOR ALL TO authenticated
            USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
            WITH CHECK (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin');
    END IF;
END $$;

-- Payment Schedules
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'payment_schedules' AND policyname = 'Allow read payment_schedules') THEN
        CREATE POLICY "Allow read payment_schedules" ON payment_schedules FOR SELECT TO authenticated USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'payment_schedules' AND policyname = 'Allow admin manage payment_schedules') THEN
        CREATE POLICY "Allow admin manage payment_schedules" ON payment_schedules FOR ALL TO authenticated
            USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
            WITH CHECK (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin');
    END IF;
END $$;

-- Currencies
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'currencies' AND policyname = 'Allow read currencies') THEN
        CREATE POLICY "Allow read currencies" ON currencies FOR SELECT TO authenticated USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'currencies' AND policyname = 'Allow admin manage currencies') THEN
        CREATE POLICY "Allow admin manage currencies" ON currencies FOR ALL TO authenticated
            USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
            WITH CHECK (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin');
    END IF;
END $$;

-- Departments (use DO block to avoid conflicts)
DO $$
BEGIN
    -- Create read policy if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'departments' AND policyname = 'Allow read departments'
    ) THEN
        CREATE POLICY "Allow read departments" ON departments FOR SELECT TO authenticated USING (true);
    END IF;

    -- Create admin manage policy if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'departments' AND policyname = 'Allow admin manage departments'
    ) THEN
        CREATE POLICY "Allow admin manage departments" ON departments FOR ALL TO authenticated
            USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
            WITH CHECK (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin');
    END IF;
END $$;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ Contract master data tables created successfully!';
    RAISE NOTICE '   - contract_types (6 defaults)';
    RAISE NOTICE '   - contract_statuses (5 defaults)';
    RAISE NOTICE '   - payment_schedules (6 defaults)';
    RAISE NOTICE '   - currencies (5 defaults)';
    RAISE NOTICE '   - departments (7 defaults)';
END $$;
