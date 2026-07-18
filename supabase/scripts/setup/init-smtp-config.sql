-- Insert SMTP configuration into app_config table
-- This script sets up Gmail SMTP config for the email system

-- Delete existing SMTP configs to avoid duplicates
DELETE FROM app_config WHERE key IN (
  'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username',
  'smtp_password', 'smtp_from_email', 'smtp_from_name'
);

-- Insert Gmail SMTP configuration
INSERT INTO app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active, created_at, updated_at)
VALUES
-- Basic SMTP settings
('smtp_host', 'smtp.gmail.com', 'SMTP server hostname', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_port', '587', 'SMTP server port (587 for TLS)', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_secure', 'false', 'Use SSL (false for TLS/STARTTLS)', 'email', 'string', false, false, true, NOW(), NOW()),

-- Authentication
('smtp_username', 'nhansu@kienthanhtin.com', 'SMTP login username (email)', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_password', 'dywf pumi yofk tpbv', 'Gmail App Password', 'email', 'string', true, false, true, NOW(), NOW()),

-- Email headers
('smtp_from_email', 'nhansu@kienthanhtin.com', 'From email address', 'email', 'string', false, false, true, NOW(), NOW()),
('smtp_from_name', 'Kiên Thành Tín Portal', 'From display name', 'email', 'string', false, false, true, NOW(), NOW());

-- Verify the configuration
SELECT 
    key, 
    value,
    CASE 
        WHEN key = 'smtp_password' THEN '***HIDDEN***'
        ELSE value
    END as display_value,
    category,
    is_active
FROM app_config 
WHERE category = 'email' 
    AND key LIKE 'smtp_%'
ORDER BY key;