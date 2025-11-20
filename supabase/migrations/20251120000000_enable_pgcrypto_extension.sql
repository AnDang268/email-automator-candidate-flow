-- Enable pgcrypto extension for password hashing functions
-- This extension provides cryptographic functions including:
-- - gen_salt(): Generate random salt for password hashing
-- - crypt(): Hash passwords using various algorithms (bcrypt, etc.)

-- Enable the extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Verify the extension is working by testing gen_salt function
DO $$
BEGIN
  -- Test that gen_salt works
  PERFORM gen_salt('bf');
  RAISE NOTICE 'pgcrypto extension enabled successfully';
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'Failed to enable pgcrypto: %', SQLERRM;
END;
$$;

COMMENT ON EXTENSION pgcrypto IS
  'Provides cryptographic functions for password hashing and encryption.
   Required for admin_update_user_password function.';
