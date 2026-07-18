-- =====================================================
-- MIGRATION: Fix app_config table schema
-- =====================================================
-- Changes config_key → key, config_value (jsonb) → value (text), config_type → data_type
-- Adds missing columns: encrypted_value, updated_by, created_by
-- =====================================================

BEGIN;

-- =====================================================
-- 1. BACKUP EXISTING DATA (if table exists)
-- =====================================================
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'app_config') THEN
        DROP TABLE IF EXISTS app_config_backup_schema_fix;
        CREATE TABLE app_config_backup_schema_fix AS
        SELECT * FROM app_config;
        RAISE NOTICE '📦 Backup created: app_config_backup_schema_fix';
    ELSE
        RAISE NOTICE '⚠️ app_config table does not exist, creating from scratch';
    END IF;
END $$;

-- =====================================================
-- 2. DROP OLD TABLE AND RECREATE WITH CORRECT SCHEMA
-- =====================================================
DROP TABLE IF EXISTS app_config CASCADE;

CREATE TABLE public.app_config (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  key character varying NOT NULL UNIQUE CHECK (key::text ~ '^[a-z0-9._]+$'::text AND length(key::text) >= 3 AND length(key::text) <= 255),
  value text,
  encrypted_value text,
  description text,
  category character varying DEFAULT 'general'::character varying,
  data_type character varying DEFAULT 'string'::character varying,
  is_encrypted boolean DEFAULT false,
  is_public boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid,
  updated_by uuid,
  CONSTRAINT app_config_pkey PRIMARY KEY (id),
  CONSTRAINT app_config_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id),
  CONSTRAINT app_config_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id)
);

DO $$ BEGIN
    RAISE NOTICE '✅ app_config table recreated with correct schema';
END $$;

-- =====================================================
-- 3. ENABLE RLS
-- =====================================================
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist
DROP POLICY IF EXISTS "Users can view public app config" ON app_config;
DROP POLICY IF EXISTS "Authenticated users can manage app config" ON app_config;

-- Create policies
CREATE POLICY "Users can view public app config"
  ON app_config FOR SELECT
  USING (is_public = true OR auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can manage app config"
  ON app_config FOR ALL
  USING (auth.role() = 'authenticated');

DO $$ BEGIN
    RAISE NOTICE '🔒 RLS policies created';
END $$;

-- =====================================================
-- 4. CREATE TRIGGER FOR updated_at
-- =====================================================
DROP TRIGGER IF EXISTS update_app_config_updated_at ON app_config;
CREATE TRIGGER update_app_config_updated_at
  BEFORE UPDATE ON app_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DO $$ BEGIN
    RAISE NOTICE '⚙️ Trigger created for updated_at';
END $$;

-- =====================================================
-- 5. MIGRATE DATA FROM BACKUP (if exists)
-- =====================================================
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'app_config_backup_schema_fix') THEN
        INSERT INTO app_config (
          id,
          key,
          value,
          description,
          category,
          data_type,
          is_encrypted,
          is_public,
          is_active,
          created_at,
          updated_at,
          created_by
        )
        SELECT
          id,
          config_key as key,
          CASE
            WHEN config_value::text = 'null' THEN NULL
            WHEN config_type = 'string' THEN config_value::text
            WHEN config_type = 'number' THEN config_value::text
            WHEN config_type = 'boolean' THEN config_value::text
            ELSE config_value::text
          END as value,
          description,
          COALESCE(category, 'general') as category,
          COALESCE(config_type, 'string') as data_type,
          COALESCE(is_encrypted, false),
          COALESCE(is_public, false),
          true as is_active,
          COALESCE(created_at, NOW()),
          COALESCE(updated_at, NOW()),
          created_by
        FROM app_config_backup_schema_fix
        ON CONFLICT (key) DO NOTHING;

        RAISE NOTICE '📥 Data migrated from backup';
    END IF;
END $$;

-- =====================================================
-- 6. INSERT DEFAULT CONFIGS (if not exist)
-- =====================================================
INSERT INTO app_config (key, value, description, category, data_type, is_public, is_active)
VALUES
  ('smtp_host', 'smtp.gmail.com', 'SMTP server host', 'email', 'string', false, true),
  ('smtp_port', '587', 'SMTP server port', 'email', 'string', false, true),
  ('smtp_secure', 'false', 'SMTP security (false=TLS, true=SSL)', 'email', 'string', false, true),
  ('smtp_username', 'nhansu@kienthanhtin.com', 'SMTP username', 'email', 'string', false, true),
  ('smtp_password', 'zkhc fsfr hpwi osrg', 'SMTP password', 'email', 'string', false, true),
  ('smtp_from_email', 'nhansu@kienthanhtin.com', 'From email address', 'email', 'string', false, true),
  ('smtp_from_name', 'Kiên Thành Tín Portal', 'From name', 'email', 'string', false, true)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

DO $$ BEGIN
    RAISE NOTICE '📧 Default SMTP configs ensured';
END $$;

-- =====================================================
-- 7. VERIFY MIGRATION
-- =====================================================
DO $$
DECLARE
    total_configs INTEGER;
    migrated_configs INTEGER;
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'app_config_backup_schema_fix') THEN
        SELECT COUNT(*) INTO total_configs FROM app_config_backup_schema_fix;
    ELSE
        total_configs := 0;
    END IF;

    SELECT COUNT(*) INTO migrated_configs FROM app_config;

    RAISE NOTICE '📊 MIGRATION SUMMARY:';
    RAISE NOTICE '  • Backup configs: %', total_configs;
    RAISE NOTICE '  • Migrated configs: %', migrated_configs;

    IF migrated_configs >= total_configs THEN
        RAISE NOTICE '✅ Migration successful!';
    ELSE
        RAISE WARNING '⚠️ Some configs may not have migrated. Please review.';
    END IF;
END $$;

-- Show final schema
DO $$ BEGIN
    RAISE NOTICE '📋 FINAL SCHEMA:';
    RAISE NOTICE '  • id (uuid)';
    RAISE NOTICE '  • key (varchar) - unique, validated';
    RAISE NOTICE '  • value (text)';
    RAISE NOTICE '  • encrypted_value (text)';
    RAISE NOTICE '  • description (text)';
    RAISE NOTICE '  • category (varchar)';
    RAISE NOTICE '  • data_type (varchar)';
    RAISE NOTICE '  • is_encrypted (boolean)';
    RAISE NOTICE '  • is_public (boolean)';
    RAISE NOTICE '  • is_active (boolean)';
    RAISE NOTICE '  • created_at (timestamptz)';
    RAISE NOTICE '  • updated_at (timestamptz)';
    RAISE NOTICE '  • created_by (uuid FK)';
    RAISE NOTICE '  • updated_by (uuid FK)';
END $$;

COMMIT;

DO $$ BEGIN
    RAISE NOTICE '🎉 MIGRATION COMPLETED SUCCESSFULLY!';
END $$;

-- =====================================================
-- ROLLBACK INSTRUCTIONS
-- =====================================================
/*
🚨 IF YOU NEED TO ROLLBACK:

BEGIN;

-- Drop new table
DROP TABLE IF EXISTS app_config CASCADE;

-- Restore from backup
CREATE TABLE app_config AS
SELECT * FROM app_config_backup_schema_fix;

-- Recreate primary key and constraints
ALTER TABLE app_config ADD PRIMARY KEY (id);
ALTER TABLE app_config ADD CONSTRAINT app_config_config_key_key UNIQUE (config_key);

-- Enable RLS
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Recreate policies
CREATE POLICY "Users can view public app config" ON app_config FOR SELECT USING (is_public = true OR auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can manage app config" ON app_config FOR ALL USING (auth.role() = 'authenticated');

COMMIT;
*/
