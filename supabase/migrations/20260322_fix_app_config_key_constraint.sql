-- Migration: fix_app_config_key_constraint
-- Purpose: Allow uppercase letters in app_config keys (needed for MISA AMIS integration)
-- Problem: A check constraint chk_key_format on app_config.key only allows lowercase [a-z0-9._]
--          This blocks uppercase keys like MISA_AMIS_ACT_APP_ID from being inserted/updated.
-- Fix:     Drop old constraint, add new one that allows uppercase A-Z

-- Step 1: Explicitly drop all known restrictive constraints
ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS chk_key_format;
ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS app_config_key_check;
ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS app_config_key_format_check;

-- Step 2: Drop any remaining check constraints that reference the lowercase-only pattern
DO $drop_loop$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.app_config'::regclass
          AND contype = 'c'
          AND (
            pg_get_constraintdef(oid) LIKE '%[a-z0-9%'
            OR pg_get_constraintdef(oid) LIKE '%chk_key%'
          )
    LOOP
        EXECUTE format('ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS %I', r.conname);
        RAISE NOTICE 'Dropped constraint: %', r.conname;
    END LOOP;
END $drop_loop$;

-- Step 3: Add new constraint that allows uppercase A-Z (and underscore via the + pattern)
ALTER TABLE public.app_config
ADD CONSTRAINT app_config_key_format_check
CHECK (
    key::text ~ '^[a-zA-Z0-9._]+$'::text
    AND length(key::text) >= 3
    AND length(key::text) <= 255
);

-- Step 4: Upsert MISA config values
INSERT INTO public.app_config (key, value, category, data_type, is_encrypted, is_public, is_active)
VALUES
  ('MISA_AMIS_ACT_APP_ID',  '04991a48-9138-42a0-93a2-1a529c47f379', 'misa', 'string', false, false, true),
  ('MISA_AMIS_ACT_ORG_CODE', 'CÔNG TY TNHH KIÊN THÀNH TÍN',         'misa', 'string', false, false, true),
  ('MISA_AMIS_ACT_BASE_URL', 'https://actapp.misa.vn',               'misa', 'string', false, false, true)
ON CONFLICT (key) DO UPDATE SET
  value      = EXCLUDED.value,
  category   = EXCLUDED.category,
  is_active  = true,
  updated_at = NOW();

-- Step 5: Upsert encrypted Access Code separately
INSERT INTO public.app_config (key, value, encrypted_value, category, data_type, is_encrypted, is_public, is_active)
VALUES (
  'MISA_AMIS_ACT_ACCESS_CODE',
  NULL,
  'dIe3QQpQ6mWBumZyAoYKbIS8zcmfg+uJhqtmly1j+xAm2HbWqDn8dQb+Al+xc4cluMwLZdqeCN9eiPaJGHRssGy8YRw5nxQZop/CVCOS2+jcnTuXzq4XrRD9233iMFzVk+UNMtx+nSLKmOh0ogovywSCFmDqolVainCotUD/Ny+YK9PV6kMGRSOiD7SJZIsOAqi56OJCIIRB077X47Aw0hEoauBlfUYIn/tOu2G1Lo+AyXz8fMNj0YgpcAMfd5eDFgeXfVOf9mHeRi2xaTpuksg==',
  'misa',
  'string',
  true,
  false,
  true
)
ON CONFLICT (key) DO UPDATE SET
  encrypted_value = EXCLUDED.encrypted_value,
  value           = NULL,
  is_encrypted    = true,
  category        = 'misa',
  is_active       = true,
  updated_at      = NOW();

-- Verify
DO $$
BEGIN
  RAISE NOTICE '✅ MISA config constraint fix complete. Constraints now on app_config:';
END $$;

SELECT conname, pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'public.app_config'::regclass
  AND contype = 'c'
ORDER BY conname;
