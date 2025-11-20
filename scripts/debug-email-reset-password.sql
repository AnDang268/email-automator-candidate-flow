-- ✅ Debug script for email reset password issues
-- Run this in Supabase SQL Editor to check configuration

-- 1. Check if email configs exist and are active
SELECT
  id,
  config_name,
  email_method,
  is_active,
  smtp_host,
  smtp_port,
  smtp_username,
  smtp_from_email,
  created_at
FROM email_configs
WHERE is_active = true
ORDER BY created_at DESC;

-- 2. Check if password reset template exists
SELECT
  id,
  code,
  template_name,
  is_active,
  category,
  created_at
FROM email_templates
WHERE code = 'TEMPLATE_PASSWORD_RESET'
ORDER BY created_at DESC;

-- 3. Check recent email logs for errors
SELECT
  id,
  recipient_email,
  subject,
  status,
  error_message,
  template_code,
  sent_at
FROM email_logs
WHERE template_code = 'TEMPLATE_PASSWORD_RESET'
  OR template_used = 'TEMPLATE_PASSWORD_RESET'
ORDER BY sent_at DESC
LIMIT 10;

-- 4. Check if test email exists in profiles
SELECT
  id,
  email,
  full_name,
  is_active,
  role,
  created_at
FROM profiles
WHERE email IN ('khoiminh212@gmail.com', 'ancldt@gmail.com')
ORDER BY created_at DESC;

-- 5. Check webhook queue for email operations
SELECT
  id,
  operation,
  status,
  payload,
  error,
  created_at
FROM webhook_queue
WHERE operation LIKE '%PASSWORD%'
  OR operation LIKE '%EMAIL%'
ORDER BY created_at DESC
LIMIT 5;
