-- Fix hr_actions foreign key constraint by adding missing action types
-- This will be executed manually in Supabase dashboard

-- First, let's see what action types exist
-- SELECT * FROM hr_action_types;

-- Add missing action types that are being referenced
INSERT INTO hr_action_types (code, name, description, is_active) VALUES
('STATUS_CHANGE', 'Status Change', 'Application status was changed', true),
('APPLICATION_CREATED', 'Application Created', 'New application was created', true),
('EMAIL_SENT', 'Email Sent', 'Email was sent to candidate', true),
('USER_CREATED', 'User Created', 'New user account was created', true),
('PASSWORD_RESET', 'Password Reset', 'Password reset was requested', true),
('ACCOUNT_ACTIVATION', 'Account Activation', 'Account activation email was sent', true)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- Check if hr_action_types table exists, if not create it
CREATE TABLE IF NOT EXISTS hr_action_types (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE hr_action_types ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow authenticated users to read hr_action_types" ON hr_action_types
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert hr_action_types" ON hr_action_types
FOR INSERT TO authenticated WITH CHECK (true);