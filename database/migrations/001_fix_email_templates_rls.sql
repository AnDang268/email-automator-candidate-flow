-- Fix RLS policies for email_templates table
-- Date: 2025-10-09

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow read access to email_templates" ON email_templates;
DROP POLICY IF EXISTS "Allow insert access to email_templates" ON email_templates;
DROP POLICY IF EXISTS "Allow update access to email_templates" ON email_templates;
DROP POLICY IF EXISTS "Allow delete access to email_templates" ON email_templates;

-- Enable RLS
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

-- Create new policies (public access for read, authenticated for write)
CREATE POLICY "Allow public read access to email_templates"
ON email_templates FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow authenticated insert access to email_templates"
ON email_templates FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow authenticated update access to email_templates"
ON email_templates FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow authenticated delete access to email_templates"
ON email_templates FOR DELETE
TO authenticated
USING (true);
