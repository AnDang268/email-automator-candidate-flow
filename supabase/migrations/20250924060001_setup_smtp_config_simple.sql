-- Setup SMTP Configuration in app_config table
-- This migration ensures the email API can find the required SMTP settings

-- First, remove any existing SMTP configuration to avoid conflicts
DELETE FROM app_config WHERE key IN (
  'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username',
  'smtp_password', 'smtp_from_email', 'smtp_from_name'
);

-- Insert SMTP configuration that matches what the API endpoint expects
INSERT INTO app_config (key, value, category, data_type, description, is_public, created_at, updated_at) VALUES
  ('smtp_host', 'smtp.gmail.com', 'email', 'string', 'SMTP Host for Gmail', false, NOW(), NOW()),
  ('smtp_port', '587', 'email', 'string', 'SMTP Port (587 for TLS)', false, NOW(), NOW()),
  ('smtp_secure', 'false', 'email', 'string', 'SMTP Security (false for TLS, true for SSL)', false, NOW(), NOW()),
  ('smtp_username', 'it@kienthanhtin.com', 'email', 'string', 'SMTP Username (Gmail email)', false, NOW(), NOW()),
  ('smtp_password', 'dywf pumi yofk tpbv', 'email', 'string', 'SMTP Password (Gmail App Password)', false, NOW(), NOW()),
  ('smtp_from_email', 'it@kienthanhtin.com', 'email', 'string', 'From Email Address', false, NOW(), NOW()),
  ('smtp_from_name', 'HR Team - Kien Thanh Tin', 'email', 'string', 'From Name displayed in emails', false, NOW(), NOW());