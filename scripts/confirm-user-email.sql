-- ✅ Script to manually confirm user email
-- Run this in Supabase SQL Editor to confirm specific users

-- Confirm email for khoiminh212@gmail.com
-- Note: You need to run this in Supabase Dashboard > SQL Editor
-- as it requires admin access to auth.users table

-- METHOD 1: Update via auth.users (requires admin access)
/*
UPDATE auth.users
SET
  email_confirmed_at = NOW(),
  confirmation_token = NULL,
  confirmation_sent_at = NULL
WHERE email = 'khoiminh212@gmail.com'
  AND email_confirmed_at IS NULL;
*/

-- METHOD 2: Use Supabase Admin API (recommended)
-- Go to Supabase Dashboard > Authentication > Users
-- Find user with email: khoiminh212@gmail.com
-- Click on user > Auto Confirm User

-- METHOD 3: Confirm ALL unconfirmed users (for development only!)
/*
UPDATE auth.users
SET
  email_confirmed_at = NOW(),
  confirmation_token = NULL,
  confirmation_sent_at = NULL
WHERE email_confirmed_at IS NULL;
*/

-- ✅ After confirmation, user should be able to login immediately

-- Check user status after confirmation:
/*
SELECT
  id,
  email,
  email_confirmed_at,
  created_at,
  last_sign_in_at
FROM auth.users
WHERE email = 'khoiminh212@gmail.com';
*/
