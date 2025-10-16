-- ============================================================================
-- Create contract_notifications table
-- This table tracks contract expiry notifications and alerts
-- ============================================================================

CREATE TABLE IF NOT EXISTS contract_notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  contract_id uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  notification_type text NOT NULL CHECK (notification_type IN ('EXPIRY_WARNING', 'RENEWAL_DUE', 'PAYMENT_DUE')),
  alert_date date NOT NULL,
  days_before_expiry integer NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
  notification_title text NOT NULL,
  notification_message text NOT NULL,
  email_recipients text[] DEFAULT ARRAY[]::text[],
  email_sent_at timestamptz,
  email_error text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_contract_notifications_contract_id ON contract_notifications(contract_id);
CREATE INDEX IF NOT EXISTS idx_contract_notifications_status ON contract_notifications(status);
CREATE INDEX IF NOT EXISTS idx_contract_notifications_alert_date ON contract_notifications(alert_date);

-- Enable RLS
ALTER TABLE contract_notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "contract_notifications_all_authenticated" ON contract_notifications;
DROP POLICY IF EXISTS "contract_notifications_read" ON contract_notifications;
DROP POLICY IF EXISTS "contract_notifications_write" ON contract_notifications;
DROP POLICY IF EXISTS "contract_notifications_update" ON contract_notifications;

-- Create policies for authenticated users
CREATE POLICY "contract_notifications_all_authenticated"
  ON contract_notifications
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Update updated_at trigger
CREATE OR REPLACE FUNCTION update_contract_notifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_contract_notifications_updated_at ON contract_notifications;
CREATE TRIGGER update_contract_notifications_updated_at
  BEFORE UPDATE ON contract_notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_contract_notifications_updated_at();

-- Grant permissions
GRANT ALL ON contract_notifications TO authenticated;
GRANT ALL ON contract_notifications TO service_role;
