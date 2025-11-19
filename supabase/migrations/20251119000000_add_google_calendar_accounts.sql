-- ================================================================
-- MIGRATION: Google Calendar Multi-Account Support
-- ================================================================
-- Purpose: Allow users to connect multiple Google Calendar accounts
-- Date: 2025-11-19
-- ================================================================

-- 1. CREATE google_calendar_accounts TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS google_calendar_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Owner
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Account Info
  account_email TEXT NOT NULL, -- Google account email
  account_name TEXT, -- Display name

  -- OAuth Tokens (encrypted)
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expiry TIMESTAMPTZ NOT NULL,

  -- Calendar Info
  calendar_id TEXT DEFAULT 'primary', -- Google Calendar ID (default: primary)
  calendar_name TEXT, -- Display name of the calendar
  calendar_timezone TEXT DEFAULT 'Asia/Ho_Chi_Minh',

  -- Permissions
  can_read BOOLEAN DEFAULT true,
  can_write BOOLEAN DEFAULT true,

  -- Settings
  is_default BOOLEAN DEFAULT false, -- Default account for this user
  is_active BOOLEAN DEFAULT true,
  auto_sync BOOLEAN DEFAULT true, -- Auto sync events to this calendar

  -- Sync Settings
  sync_direction VARCHAR(20) DEFAULT 'bidirectional', -- to_google, from_google, bidirectional
  sync_event_types TEXT[] DEFAULT ARRAY['interview', 'meeting'], -- Which event types to sync

  -- Metadata
  last_sync_at TIMESTAMPTZ,
  last_sync_status VARCHAR(20), -- success, error
  last_sync_error TEXT,

  -- Audit
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  UNIQUE(user_id, account_email), -- One entry per user per email

  -- Index for faster lookups
  CONSTRAINT valid_sync_direction CHECK (sync_direction IN ('to_google', 'from_google', 'bidirectional'))
);

-- Create indexes
CREATE INDEX idx_google_calendar_accounts_user_id ON google_calendar_accounts(user_id);
CREATE INDEX idx_google_calendar_accounts_active ON google_calendar_accounts(user_id, is_active) WHERE is_active = true;
CREATE INDEX idx_google_calendar_accounts_default ON google_calendar_accounts(user_id, is_default) WHERE is_default = true;

-- 2. ADD FOREIGN KEY TO calendar_events
-- ======================================

-- Add column to track which Google account was used to sync
ALTER TABLE calendar_events
ADD COLUMN IF NOT EXISTS google_account_id UUID REFERENCES google_calendar_accounts(id) ON DELETE SET NULL;

-- Create index
CREATE INDEX IF NOT EXISTS idx_calendar_events_google_account ON calendar_events(google_account_id);

-- 3. ENABLE RLS
-- =============

ALTER TABLE google_calendar_accounts ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own accounts
CREATE POLICY "Users can view their own Google Calendar accounts"
ON google_calendar_accounts
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Policy: Users can insert their own accounts
CREATE POLICY "Users can add their own Google Calendar accounts"
ON google_calendar_accounts
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Policy: Users can update their own accounts
CREATE POLICY "Users can update their own Google Calendar accounts"
ON google_calendar_accounts
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Policy: Users can delete their own accounts
CREATE POLICY "Users can delete their own Google Calendar accounts"
ON google_calendar_accounts
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- 4. HELPER FUNCTIONS
-- ===================

-- Function to ensure only one default account per user
CREATE OR REPLACE FUNCTION ensure_single_default_google_account()
RETURNS TRIGGER AS $$
BEGIN
  -- If setting as default, unset all other defaults for this user
  IF NEW.is_default = true THEN
    UPDATE google_calendar_accounts
    SET is_default = false
    WHERE user_id = NEW.user_id
      AND id != NEW.id
      AND is_default = true;
  END IF;

  -- If this is the first account, make it default
  IF NOT EXISTS (
    SELECT 1 FROM google_calendar_accounts
    WHERE user_id = NEW.user_id AND id != NEW.id
  ) THEN
    NEW.is_default = true;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to ensure single default
CREATE TRIGGER trigger_ensure_single_default_google_account
BEFORE INSERT OR UPDATE ON google_calendar_accounts
FOR EACH ROW
EXECUTE FUNCTION ensure_single_default_google_account();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_google_calendar_accounts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER trigger_update_google_calendar_accounts_updated_at
BEFORE UPDATE ON google_calendar_accounts
FOR EACH ROW
EXECUTE FUNCTION update_google_calendar_accounts_updated_at();

-- 5. MIGRATION DATA FROM app_config (if exists)
-- ==============================================

-- Migrate existing single-account data from app_config to google_calendar_accounts
-- This is a one-time migration for users who already connected their calendar

DO $$
DECLARE
  v_user_id UUID;
  v_access_token TEXT;
  v_refresh_token TEXT;
  v_token_expiry TEXT;
BEGIN
  -- Find all users who have connected Google Calendar via old method
  FOR v_user_id IN
    SELECT DISTINCT substring(key, 'google_calendar\.user\.([a-f0-9\-]+)\.access_token') AS user_id
    FROM app_config
    WHERE key LIKE 'google_calendar.user.%.access_token'
  LOOP
    -- Get tokens from app_config
    SELECT value INTO v_access_token
    FROM app_config
    WHERE key = 'google_calendar.user.' || v_user_id || '.access_token';

    SELECT value INTO v_refresh_token
    FROM app_config
    WHERE key = 'google_calendar.user.' || v_user_id || '.refresh_token';

    SELECT value INTO v_token_expiry
    FROM app_config
    WHERE key = 'google_calendar.user.' || v_user_id || '.token_expiry';

    -- Only migrate if we have all required tokens
    IF v_access_token IS NOT NULL AND v_refresh_token IS NOT NULL THEN
      -- Insert into google_calendar_accounts
      INSERT INTO google_calendar_accounts (
        user_id,
        account_email,
        account_name,
        access_token,
        refresh_token,
        token_expiry,
        is_default,
        is_active
      ) VALUES (
        v_user_id::UUID,
        'Migrated Account', -- Placeholder - will be updated on first sync
        'Primary Calendar',
        v_access_token,
        v_refresh_token,
        COALESCE(v_token_expiry::TIMESTAMPTZ, NOW() + INTERVAL '1 hour'),
        true,
        true
      )
      ON CONFLICT (user_id, account_email) DO NOTHING;

      RAISE NOTICE 'Migrated Google Calendar for user: %', v_user_id;
    END IF;
  END LOOP;
END $$;

-- 6. COMMENTS
-- ===========

COMMENT ON TABLE google_calendar_accounts IS 'Stores multiple Google Calendar account connections per user';
COMMENT ON COLUMN google_calendar_accounts.user_id IS 'User who owns this Google Calendar connection';
COMMENT ON COLUMN google_calendar_accounts.account_email IS 'Email of the connected Google account';
COMMENT ON COLUMN google_calendar_accounts.is_default IS 'Default account to use when creating events';
COMMENT ON COLUMN google_calendar_accounts.sync_direction IS 'Direction of sync: to_google, from_google, or bidirectional';
COMMENT ON COLUMN google_calendar_accounts.sync_event_types IS 'Array of event types to sync (e.g., interview, meeting)';
COMMENT ON COLUMN calendar_events.google_account_id IS 'Which Google Calendar account this event was synced with';
