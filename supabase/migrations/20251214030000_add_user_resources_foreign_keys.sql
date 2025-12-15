-- Add foreign key constraints for user_resources table
-- This ensures PostgREST can perform JOINs properly

-- 1. Add foreign key for user_id -> profiles(id) if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'user_resources_user_id_fkey'
        AND table_name = 'user_resources'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_user_id_fkey
            FOREIGN KEY (user_id)
            REFERENCES profiles(id)
            ON DELETE CASCADE;
        RAISE NOTICE '✅ Added foreign key: user_id -> profiles(id)';
    ELSE
        RAISE NOTICE '⏭️  Foreign key user_resources_user_id_fkey already exists';
    END IF;
END $$;

-- 2. Add foreign key for handover_to_user_id -> profiles(id) if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'user_resources_handover_to_user_id_fkey'
        AND table_name = 'user_resources'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_handover_to_user_id_fkey
            FOREIGN KEY (handover_to_user_id)
            REFERENCES profiles(id)
            ON DELETE SET NULL;
        RAISE NOTICE '✅ Added foreign key: handover_to_user_id -> profiles(id)';
    ELSE
        RAISE NOTICE '⏭️  Foreign key user_resources_handover_to_user_id_fkey already exists';
    END IF;
END $$;

-- 3. Add foreign key for related_asset_id -> assets(id) if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'user_resources_related_asset_id_fkey'
        AND table_name = 'user_resources'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_related_asset_id_fkey
            FOREIGN KEY (related_asset_id)
            REFERENCES assets(id)
            ON DELETE SET NULL;
        RAISE NOTICE '✅ Added foreign key: related_asset_id -> assets(id)';
    ELSE
        RAISE NOTICE '⏭️  Foreign key user_resources_related_asset_id_fkey already exists';
    END IF;
END $$;

-- 4. Add foreign key for related_network_device_id -> network_devices(id) if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'user_resources_related_network_device_id_fkey'
        AND table_name = 'user_resources'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_related_network_device_id_fkey
            FOREIGN KEY (related_network_device_id)
            REFERENCES network_devices(id)
            ON DELETE SET NULL;
        RAISE NOTICE '✅ Added foreign key: related_network_device_id -> network_devices(id)';
    ELSE
        RAISE NOTICE '⏭️  Foreign key user_resources_related_network_device_id_fkey already exists';
    END IF;
END $$;

-- 5. Add foreign key for related_contract_id -> contracts(id) if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'user_resources_related_contract_id_fkey'
        AND table_name = 'user_resources'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_related_contract_id_fkey
            FOREIGN KEY (related_contract_id)
            REFERENCES contracts(id)
            ON DELETE SET NULL;
        RAISE NOTICE '✅ Added foreign key: related_contract_id -> contracts(id)';
    ELSE
        RAISE NOTICE '⏭️  Foreign key user_resources_related_contract_id_fkey already exists';
    END IF;
END $$;

-- 6. Add foreign key for created_by -> profiles(id) if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'user_resources_created_by_fkey'
        AND table_name = 'user_resources'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_created_by_fkey
            FOREIGN KEY (created_by)
            REFERENCES profiles(id)
            ON DELETE SET NULL;
        RAISE NOTICE '✅ Added foreign key: created_by -> profiles(id)';
    ELSE
        RAISE NOTICE '⏭️  Foreign key user_resources_created_by_fkey already exists';
    END IF;
END $$;

-- 7. Add foreign key for updated_by -> profiles(id) if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'user_resources_updated_by_fkey'
        AND table_name = 'user_resources'
    ) THEN
        ALTER TABLE user_resources
            ADD CONSTRAINT user_resources_updated_by_fkey
            FOREIGN KEY (updated_by)
            REFERENCES profiles(id)
            ON DELETE SET NULL;
        RAISE NOTICE '✅ Added foreign key: updated_by -> profiles(id)';
    ELSE
        RAISE NOTICE '⏭️  Foreign key user_resources_updated_by_fkey already exists';
    END IF;
END $$;

-- 8. Create indexes for better JOIN performance
CREATE INDEX IF NOT EXISTS idx_user_resources_user_id ON user_resources(user_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_handover_to_user_id ON user_resources(handover_to_user_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_related_asset_id ON user_resources(related_asset_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_related_network_device_id ON user_resources(related_network_device_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_related_contract_id ON user_resources(related_contract_id);

-- Final success message
DO $$
BEGIN
    RAISE NOTICE '✅ All foreign key constraints and indexes created successfully!';
END $$;
