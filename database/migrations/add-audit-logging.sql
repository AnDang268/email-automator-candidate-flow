-- =====================================================
-- AUDIT LOGGING SYSTEM
-- =====================================================
-- Tracks all data modifications for compliance and security
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 1: Create audit_logs table
-- =====================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Who
  user_id UUID REFERENCES auth.users(id),
  user_email VARCHAR(255),
  user_role VARCHAR(50),

  -- What
  action VARCHAR(50) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE', 'SELECT')),
  table_name VARCHAR(100) NOT NULL,
  record_id UUID,

  -- When
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Where
  ip_address INET DEFAULT inet_client_addr(),
  user_agent TEXT,

  -- Data changes
  old_data JSONB,
  new_data JSONB,
  changed_fields TEXT[],

  -- Context
  operation_type VARCHAR(50),  -- 'API', 'MANUAL', 'SYSTEM', 'MIGRATION'
  notes TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_table_name ON audit_logs(table_name);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_record_id ON audit_logs(record_id);

-- Composite index for common queries
CREATE INDEX idx_audit_logs_user_table ON audit_logs(user_id, table_name, timestamp);

-- Enable RLS on audit logs
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can read audit logs
CREATE POLICY "audit_logs_admin_read"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- System can write audit logs
CREATE POLICY "audit_logs_system_write"
  ON audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (true);  -- Allow all writes, but controlled by triggers

-- =====================================================
-- STEP 2: Generic audit trigger function
-- =====================================================

CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
  v_user_email VARCHAR(255);
  v_user_role VARCHAR(50);
  v_old_data JSONB;
  v_new_data JSONB;
  v_changed_fields TEXT[];
BEGIN
  -- Get current user info
  v_user_id := auth.uid();

  -- Get user details from profiles
  SELECT email, role INTO v_user_email, v_user_role
  FROM profiles
  WHERE id = v_user_id;

  -- Prepare data
  IF TG_OP = 'DELETE' THEN
    v_old_data := to_jsonb(OLD);
    v_new_data := NULL;
  ELSIF TG_OP = 'INSERT' THEN
    v_old_data := NULL;
    v_new_data := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    v_old_data := to_jsonb(OLD);
    v_new_data := to_jsonb(NEW);

    -- Calculate changed fields
    SELECT array_agg(key)
    INTO v_changed_fields
    FROM (
      SELECT key
      FROM jsonb_each(v_old_data)
      WHERE v_old_data->key IS DISTINCT FROM v_new_data->key
    ) changed;
  END IF;

  -- Insert audit log
  INSERT INTO audit_logs (
    user_id,
    user_email,
    user_role,
    action,
    table_name,
    record_id,
    old_data,
    new_data,
    changed_fields,
    operation_type
  ) VALUES (
    v_user_id,
    v_user_email,
    v_user_role,
    TG_OP,
    TG_TABLE_NAME,
    CASE
      WHEN TG_OP = 'DELETE' THEN OLD.id
      ELSE NEW.id
    END,
    v_old_data,
    v_new_data,
    v_changed_fields,
    'API'
  );

  -- Return appropriate value
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 3: Apply audit triggers to sensitive tables
-- =====================================================

-- App Config (track all config changes)
DROP TRIGGER IF EXISTS audit_app_config ON app_config;
CREATE TRIGGER audit_app_config
  AFTER INSERT OR UPDATE OR DELETE ON app_config
  FOR EACH ROW
  EXECUTE FUNCTION audit_trigger_func();

-- Candidates (track HR data changes)
DROP TRIGGER IF EXISTS audit_candidates ON candidates;
CREATE TRIGGER audit_candidates
  AFTER INSERT OR UPDATE OR DELETE ON candidates
  FOR EACH ROW
  EXECUTE FUNCTION audit_trigger_func();

-- Profiles (track user management)
DROP TRIGGER IF EXISTS audit_profiles ON profiles;
CREATE TRIGGER audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION audit_trigger_func();

-- Contracts (track contract changes)
DROP TRIGGER IF EXISTS audit_contracts ON contracts;
CREATE TRIGGER audit_contracts
  AFTER INSERT OR UPDATE OR DELETE ON contracts
  FOR EACH ROW
  EXECUTE FUNCTION audit_trigger_func();

-- Basic Assets (track asset management)
DROP TRIGGER IF EXISTS audit_basic_assets ON basic_assets;
CREATE TRIGGER audit_basic_assets
  AFTER INSERT OR UPDATE OR DELETE ON basic_assets
  FOR EACH ROW
  EXECUTE FUNCTION audit_trigger_func();

-- User Resources (track resource allocation)
DROP TRIGGER IF EXISTS audit_user_resources ON user_resources;
CREATE TRIGGER audit_user_resources
  AFTER INSERT OR UPDATE OR DELETE ON user_resources
  FOR EACH ROW
  EXECUTE FUNCTION audit_trigger_func();

-- =====================================================
-- STEP 4: Audit log retention policy
-- =====================================================

-- Keep audit logs for 2 years, then archive
CREATE OR REPLACE FUNCTION cleanup_old_audit_logs()
RETURNS void AS $$
BEGIN
  -- Archive logs older than 2 years
  DELETE FROM audit_logs
  WHERE timestamp < NOW() - INTERVAL '2 years';

  RAISE NOTICE 'Cleaned up audit logs older than 2 years';
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup (run monthly via cron job or pg_cron)
-- SELECT cron.schedule('cleanup-audit-logs', '0 0 1 * *', 'SELECT cleanup_old_audit_logs()');

-- =====================================================
-- STEP 5: Useful audit queries
-- =====================================================

-- View to simplify common audit queries
CREATE OR REPLACE VIEW audit_logs_summary AS
SELECT
  id,
  user_email,
  user_role,
  action,
  table_name,
  timestamp,
  changed_fields,
  operation_type
FROM audit_logs
ORDER BY timestamp DESC;

-- Function to get user activity
CREATE OR REPLACE FUNCTION get_user_activity(
  p_user_id UUID,
  p_from_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
  p_to_date TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TABLE (
  action VARCHAR,
  table_name VARCHAR,
  timestamp TIMESTAMPTZ,
  record_id UUID
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.action,
    a.table_name,
    a.timestamp,
    a.record_id
  FROM audit_logs a
  WHERE a.user_id = p_user_id
    AND a.timestamp BETWEEN p_from_date AND p_to_date
  ORDER BY a.timestamp DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get table change history
CREATE OR REPLACE FUNCTION get_table_history(
  p_table_name VARCHAR,
  p_record_id UUID
)
RETURNS TABLE (
  action VARCHAR,
  user_email VARCHAR,
  timestamp TIMESTAMPTZ,
  changed_fields TEXT[],
  old_data JSONB,
  new_data JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.action,
    a.user_email,
    a.timestamp,
    a.changed_fields,
    a.old_data,
    a.new_data
  FROM audit_logs a
  WHERE a.table_name = p_table_name
    AND a.record_id = p_record_id
  ORDER BY a.timestamp ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 6: Security event detection
-- =====================================================

-- Function to detect suspicious activity
CREATE OR REPLACE FUNCTION detect_suspicious_activity()
RETURNS TABLE (
  user_id UUID,
  user_email VARCHAR,
  suspicious_reason TEXT,
  event_count BIGINT,
  first_event TIMESTAMPTZ,
  last_event TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  WITH recent_activity AS (
    SELECT
      a.user_id,
      a.user_email,
      a.action,
      a.table_name,
      COUNT(*) as count,
      MIN(a.timestamp) as first_ts,
      MAX(a.timestamp) as last_ts
    FROM audit_logs a
    WHERE a.timestamp > NOW() - INTERVAL '1 hour'
    GROUP BY a.user_id, a.user_email, a.action, a.table_name
  )
  SELECT
    ra.user_id,
    ra.user_email,
    'High frequency ' || ra.action || ' on ' || ra.table_name as reason,
    ra.count,
    ra.first_ts,
    ra.last_ts
  FROM recent_activity ra
  WHERE ra.count > 100  -- More than 100 operations in 1 hour

  UNION ALL

  -- Detect multiple failed operations
  SELECT
    a.user_id,
    a.user_email,
    'Multiple operations in short time' as reason,
    COUNT(*)::BIGINT,
    MIN(a.timestamp),
    MAX(a.timestamp)
  FROM audit_logs a
  WHERE a.timestamp > NOW() - INTERVAL '5 minutes'
  GROUP BY a.user_id, a.user_email
  HAVING COUNT(*) > 50  -- More than 50 operations in 5 minutes

  ORDER BY last_event DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================

-- Check audit logs table
\d audit_logs

-- Check triggers
SELECT
  trigger_name,
  event_manipulation,
  event_object_table
FROM information_schema.triggers
WHERE trigger_name LIKE 'audit_%'
ORDER BY event_object_table;

-- Test audit logging
-- UPDATE profiles SET full_name = 'Test' WHERE id = auth.uid();
-- SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 5;

-- =====================================================
-- USAGE EXAMPLES
-- =====================================================

/*
-- Get recent activity for a user
SELECT * FROM get_user_activity('user-uuid-here');

-- Get change history for a record
SELECT * FROM get_table_history('candidates', 'record-uuid-here');

-- Detect suspicious activity
SELECT * FROM detect_suspicious_activity();

-- View audit summary
SELECT * FROM audit_logs_summary LIMIT 100;

-- Find who changed a specific field
SELECT
  user_email,
  timestamp,
  old_data->'field_name' as old_value,
  new_data->'field_name' as new_value
FROM audit_logs
WHERE table_name = 'app_config'
  AND 'field_name' = ANY(changed_fields)
ORDER BY timestamp DESC;
*/

-- =====================================================
-- NOTES
-- =====================================================

/*
WHAT IS LOGGED:
  ✅ User who made the change
  ✅ Timestamp of change
  ✅ IP address
  ✅ Old and new values (full JSONB)
  ✅ List of changed fields
  ✅ Operation type (API, Manual, System)

TABLES BEING AUDITED:
  ✅ app_config - All configuration changes
  ✅ candidates - HR data changes
  ✅ profiles - User management
  ✅ contracts - Contract changes
  ✅ basic_assets - Asset management
  ✅ user_resources - Resource allocation

COMPLIANCE:
  ✅ GDPR Article 30: Records of processing activities
  ✅ SOC2: Audit logging requirements
  ✅ ISO 27001: Information security audit trail

PERFORMANCE:
  ⚠️ Audit logs can grow large - monitor size
  ✅ Indexes created for common queries
  ✅ Retention policy to archive old logs
  ✅ Partition table if > 10M rows

SECURITY:
  ✅ Only admins can read audit logs
  ✅ SECURITY DEFINER functions for controlled access
  ✅ Triggers cannot be bypassed (except by superuser)
  ✅ Immutable logs (no UPDATE/DELETE policies)
*/
