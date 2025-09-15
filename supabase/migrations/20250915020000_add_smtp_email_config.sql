-- Add SMTP email configuration to app_config table
-- This allows dynamic email settings management instead of hardcoded values

INSERT INTO app_config (key, value, description, category, data_type, is_public) VALUES
  -- SMTP Email Configuration (public settings)
  ('smtp.host', 'smtp.gmail.com', 'SMTP server hostname', 'email', 'string', false),
  ('smtp.port', '587', 'SMTP server port', 'email', 'number', false),
  ('smtp.secure', 'false', 'Use TLS/SSL for SMTP', 'email', 'boolean', false),
  ('smtp.from_name', 'Kiên Thành Tín HR', 'Default sender name for emails', 'email', 'string', true),
  ('smtp.from_email', 'nhansu@kienthanhtin.com', 'Default sender email address', 'email', 'string', false),
  ('smtp.reply_to', 'nhansu@kienthanhtin.com', 'Default reply-to email address', 'email', 'string', false),

  -- Email Template Configuration
  ('email.template.company_name', 'CÔNG TY TNHH KIÊN THÀNH TÍN', 'Company name for email templates', 'email', 'string', true),
  ('email.template.company_address', '66 An Dương Vương, P. An Lạc, TP. HCM', 'Company address for email templates', 'email', 'string', true),
  ('email.template.contact_phone', '0123456789', 'Company contact phone for emails', 'email', 'string', true),
  ('email.template.company_website', 'www.kienthanhtin.com', 'Company website for emails', 'email', 'string', true),

  -- HR Workflow Configuration
  ('hr.default_interview_time', '14:00', 'Default interview time', 'hr', 'string', true),
  ('hr.interview_location', '66 An Dương Vương, P. An Lạc, TP. HCM', 'Default interview location', 'hr', 'string', true),
  ('hr.default_interviewer', 'Bộ phận Nhân sự', 'Default interviewer name', 'hr', 'string', true),
  ('hr.contact_person', 'Hr Team', 'Default HR contact person name', 'hr', 'string', true)

-- Note: SMTP username and password are handled separately with encryption
ON CONFLICT (key) DO NOTHING;

-- Add comment
COMMENT ON COLUMN app_config.encrypted_value IS 'For sensitive values like SMTP passwords - use this field instead of value';

-- Add function to get email config easily
CREATE OR REPLACE FUNCTION get_email_config()
RETURNS TABLE (
  smtp_host text,
  smtp_port integer,
  smtp_from_email text,
  smtp_from_name text,
  company_name text,
  company_address text,
  contact_phone text,
  company_website text,
  interview_time text,
  interview_location text,
  default_interviewer text,
  contact_person text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  WITH config_values AS (
    SELECT key, value FROM app_config
    WHERE key IN (
      'smtp.host', 'smtp.port', 'smtp.from_email', 'smtp.from_name',
      'email.template.company_name', 'email.template.company_address',
      'email.template.contact_phone', 'email.template.company_website',
      'hr.default_interview_time', 'hr.interview_location',
      'hr.default_interviewer', 'hr.contact_person'
    )
  )
  SELECT
    (SELECT value FROM config_values WHERE key = 'smtp.host')::text,
    (SELECT value FROM config_values WHERE key = 'smtp.port')::integer,
    (SELECT value FROM config_values WHERE key = 'smtp.from_email')::text,
    (SELECT value FROM config_values WHERE key = 'smtp.from_name')::text,
    (SELECT value FROM config_values WHERE key = 'email.template.company_name')::text,
    (SELECT value FROM config_values WHERE key = 'email.template.company_address')::text,
    (SELECT value FROM config_values WHERE key = 'email.template.contact_phone')::text,
    (SELECT value FROM config_values WHERE key = 'email.template.company_website')::text,
    (SELECT value FROM config_values WHERE key = 'hr.default_interview_time')::text,
    (SELECT value FROM config_values WHERE key = 'hr.interview_location')::text,
    (SELECT value FROM config_values WHERE key = 'hr.default_interviewer')::text,
    (SELECT value FROM config_values WHERE key = 'hr.contact_person')::text;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_email_config() TO authenticated;

-- Add comment for function
COMMENT ON FUNCTION get_email_config() IS 'Get email configuration from app_config table for use in email services';