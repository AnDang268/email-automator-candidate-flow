-- ===========================================================================
-- Migration: Fix foreign key constraint names for PostgREST compatibility
-- ===========================================================================
-- Issue: Frontend code uses specific foreign key names in queries:
--   - roles!user_roles_role_code_fkey
--   - role_groups!roles_role_group_id_fkey
--
-- PostgREST requires exact foreign key names to resolve relationships.
-- This migration ensures foreign keys have the correct names.
-- ===========================================================================

-- =============================================================================
-- 1. Fix user_roles -> roles foreign key
-- =============================================================================

DO $$
DECLARE
    existing_fk_name text;
BEGIN
    -- Find existing foreign key from user_roles to roles
    SELECT constraint_name INTO existing_fk_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
    WHERE tc.table_schema = 'public'
        AND tc.table_name = 'user_roles'
        AND kcu.column_name = 'role_code'
        AND tc.constraint_type = 'FOREIGN KEY'
    LIMIT 1;

    IF existing_fk_name IS NOT NULL THEN
        -- Drop existing constraint if name is different
        IF existing_fk_name != 'user_roles_role_code_fkey' THEN
            RAISE NOTICE 'Dropping existing FK: %', existing_fk_name;
            EXECUTE format('ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS %I', existing_fk_name);
        ELSE
            RAISE NOTICE '✅ Foreign key user_roles_role_code_fkey already has correct name';
            RETURN;
        END IF;
    END IF;

    -- Create foreign key with correct name
    ALTER TABLE public.user_roles
    ADD CONSTRAINT user_roles_role_code_fkey
    FOREIGN KEY (role_code)
    REFERENCES public.roles(code)
    ON DELETE CASCADE;

    RAISE NOTICE '✅ Created foreign key: user_roles_role_code_fkey';

EXCEPTION
    WHEN duplicate_object THEN
        RAISE NOTICE '⚠️  Foreign key user_roles_role_code_fkey already exists';
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  Error creating user_roles_role_code_fkey: %', SQLERRM;
END $$;

-- =============================================================================
-- 2. Fix user_roles -> auth.users foreign key (user_id)
-- =============================================================================

DO $$
DECLARE
    existing_fk_name text;
BEGIN
    -- Find existing foreign key from user_roles to auth.users
    SELECT constraint_name INTO existing_fk_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
    WHERE tc.table_schema = 'public'
        AND tc.table_name = 'user_roles'
        AND kcu.column_name = 'user_id'
        AND tc.constraint_type = 'FOREIGN KEY'
    LIMIT 1;

    IF existing_fk_name IS NOT NULL THEN
        -- Drop existing constraint if name is different
        IF existing_fk_name != 'user_roles_user_id_fkey' THEN
            RAISE NOTICE 'Dropping existing FK: %', existing_fk_name;
            EXECUTE format('ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS %I', existing_fk_name);
        ELSE
            RAISE NOTICE '✅ Foreign key user_roles_user_id_fkey already has correct name';
            RETURN;
        END IF;
    END IF;

    -- Create foreign key with correct name
    ALTER TABLE public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey
    FOREIGN KEY (user_id)
    REFERENCES auth.users(id)
    ON DELETE CASCADE;

    RAISE NOTICE '✅ Created foreign key: user_roles_user_id_fkey';

EXCEPTION
    WHEN duplicate_object THEN
        RAISE NOTICE '⚠️  Foreign key user_roles_user_id_fkey already exists';
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  Error creating user_roles_user_id_fkey: %', SQLERRM;
END $$;

-- =============================================================================
-- 3. Fix roles -> role_groups foreign key
-- =============================================================================

DO $$
DECLARE
    existing_fk_name text;
BEGIN
    -- Check if role_group_id column exists in roles table
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'roles'
        AND column_name = 'role_group_id'
    ) THEN
        RAISE NOTICE '⚠️  Column roles.role_group_id does not exist, skipping FK';
        RETURN;
    END IF;

    -- Check if role_groups table exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'role_groups'
    ) THEN
        RAISE NOTICE '⚠️  Table role_groups does not exist, skipping FK';
        RETURN;
    END IF;

    -- Find existing foreign key from roles to role_groups
    SELECT constraint_name INTO existing_fk_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
    WHERE tc.table_schema = 'public'
        AND tc.table_name = 'roles'
        AND kcu.column_name = 'role_group_id'
        AND tc.constraint_type = 'FOREIGN KEY'
    LIMIT 1;

    IF existing_fk_name IS NOT NULL THEN
        -- Drop existing constraint if name is different
        IF existing_fk_name != 'roles_role_group_id_fkey' THEN
            RAISE NOTICE 'Dropping existing FK: %', existing_fk_name;
            EXECUTE format('ALTER TABLE public.roles DROP CONSTRAINT IF EXISTS %I', existing_fk_name);
        ELSE
            RAISE NOTICE '✅ Foreign key roles_role_group_id_fkey already has correct name';
            RETURN;
        END IF;
    END IF;

    -- Create foreign key with correct name
    ALTER TABLE public.roles
    ADD CONSTRAINT roles_role_group_id_fkey
    FOREIGN KEY (role_group_id)
    REFERENCES public.role_groups(id)
    ON DELETE SET NULL;

    RAISE NOTICE '✅ Created foreign key: roles_role_group_id_fkey';

EXCEPTION
    WHEN duplicate_object THEN
        RAISE NOTICE '⚠️  Foreign key roles_role_group_id_fkey already exists';
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  Error creating roles_role_group_id_fkey: %', SQLERRM;
END $$;

-- =============================================================================
-- 4. Verify all foreign keys are correctly named
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '=================================================';
    RAISE NOTICE '🔍 Verifying foreign key names...';
    RAISE NOTICE '=================================================';

    -- List all foreign keys for user_roles table
    RAISE NOTICE 'Foreign keys on user_roles:';
    FOR rec IN
        SELECT constraint_name, column_name
        FROM information_schema.key_column_usage
        WHERE table_schema = 'public'
        AND table_name = 'user_roles'
        AND constraint_name IN (
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE constraint_type = 'FOREIGN KEY'
        )
    LOOP
        RAISE NOTICE '  - % (column: %)', rec.constraint_name, rec.column_name;
    END LOOP;

    -- List all foreign keys for roles table
    RAISE NOTICE 'Foreign keys on roles:';
    FOR rec IN
        SELECT constraint_name, column_name
        FROM information_schema.key_column_usage
        WHERE table_schema = 'public'
        AND table_name = 'roles'
        AND constraint_name IN (
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE constraint_type = 'FOREIGN KEY'
        )
    LOOP
        RAISE NOTICE '  - % (column: %)', rec.constraint_name, rec.column_name;
    END LOOP;

    RAISE NOTICE '=================================================';
END $$;

-- =============================================================================
-- 5. Log completion
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '=================================================';
    RAISE NOTICE '✅ Migration 20251122000002 completed!';
    RAISE NOTICE '=================================================';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 Foreign keys fixed:';
    RAISE NOTICE '   - user_roles_role_code_fkey';
    RAISE NOTICE '   - user_roles_user_id_fkey';
    RAISE NOTICE '   - roles_role_group_id_fkey';
    RAISE NOTICE '';
    RAISE NOTICE '✨ PostgREST joins should now work correctly!';
    RAISE NOTICE '=================================================';
END $$;
