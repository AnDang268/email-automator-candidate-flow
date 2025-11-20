-- ✅ Auto-confirm email for development environment
-- This helps developers login immediately without email confirmation
--
-- NOTE: This should be DISABLED in production for security reasons!
-- In production, users MUST confirm their email addresses.

-- Create a trigger function to auto-confirm emails for new sign-ups
CREATE OR REPLACE FUNCTION auto_confirm_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Only auto-confirm if email_confirmed_at is not set
  -- This allows manual confirmation to still work
  IF NEW.email_confirmed_at IS NULL THEN
    NEW.email_confirmed_at := NOW();
    NEW.confirmation_token := NULL;
    NEW.confirmation_sent_at := NULL;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on auth.users table (if not exists)
DO $$
BEGIN
  -- Drop existing trigger if it exists
  DROP TRIGGER IF EXISTS on_auth_user_created_auto_confirm ON auth.users;

  -- Create new trigger
  CREATE TRIGGER on_auth_user_created_auto_confirm
    BEFORE INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION auto_confirm_user();

  RAISE NOTICE '✅ Auto-confirm email trigger created successfully';
  RAISE NOTICE '⚠️ WARNING: This should be disabled in production!';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create auto-confirm trigger: %', SQLERRM;
END $$;

-- Also update existing unconfirmed users (for development)
-- Uncomment this if you want to auto-confirm existing users:
/*
UPDATE auth.users
SET
  email_confirmed_at = NOW(),
  confirmation_token = NULL,
  confirmation_sent_at = NULL
WHERE email_confirmed_at IS NULL
  AND email IS NOT NULL;
*/

COMMENT ON FUNCTION auto_confirm_user() IS
  'Auto-confirms user email on signup for development.
   ⚠️ MUST BE DISABLED IN PRODUCTION!';
