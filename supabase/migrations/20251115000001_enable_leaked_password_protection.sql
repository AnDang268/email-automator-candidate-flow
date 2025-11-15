-- Enable Leaked Password Protection
-- This migration documents the security enhancement for password protection
-- Reference: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection

-- ============================================================================
-- Auth Configuration Changes
-- ============================================================================
-- The following configuration has been added to supabase/config.toml:
--
-- [auth.password_requirements]
-- min_length = 8
-- check_leaked_passwords = true
--
-- This enables leaked password protection by checking passwords against
-- the HaveIBeenPwned database to prevent use of compromised passwords.
-- ============================================================================

-- For hosted Supabase projects, this can also be enabled via Dashboard:
-- Authentication > Settings > Password Security > Enable Leaked Password Protection

-- Add a comment to track this security enhancement
COMMENT ON SCHEMA auth IS 'Leaked password protection enabled via config.toml - checks passwords against HaveIBeenPwned.org';
