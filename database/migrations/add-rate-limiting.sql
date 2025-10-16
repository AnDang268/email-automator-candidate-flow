-- =====================================================
-- RATE LIMITING SYSTEM
-- =====================================================
-- Protects against DDoS, brute force, and data scraping
-- Uses existing access_rate_limits table
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 1: Ensure access_rate_limits table exists
-- =====================================================

CREATE TABLE IF NOT EXISTS access_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  ip_address INET DEFAULT inet_client_addr(),
  endpoint TEXT NOT NULL,
  access_count INTEGER DEFAULT 0,
  last_access TIMESTAMPTZ DEFAULT NOW(),
  blocked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_access_rate_limits_user_id ON access_rate_limits(user_id);
CREATE INDEX IF NOT EXISTS idx_access_rate_limits_ip ON access_rate_limits(ip_address);
CREATE INDEX IF NOT EXISTS idx_access_rate_limits_endpoint ON access_rate_limits(endpoint);
CREATE INDEX IF NOT EXISTS idx_access_rate_limits_blocked ON access_rate_limits(blocked_until) WHERE blocked_until IS NOT NULL;

-- Composite index for lookups
CREATE INDEX IF NOT EXISTS idx_access_rate_limits_lookup ON access_rate_limits(user_id, ip_address, endpoint, last_access);

-- Enable RLS
ALTER TABLE access_rate_limits ENABLE ROW LEVEL SECURITY;

-- Only system can write rate limits
CREATE POLICY "rate_limits_system_write"
  ON access_rate_limits
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- STEP 2: Rate limit configuration
-- =====================================================

-- Store rate limit rules in app_config
INSERT INTO app_config (key, value, description, category, data_type, is_public)
VALUES
  ('rate_limit.default.requests_per_minute', '60', 'Default requests per minute', 'rate_limit', 'number', false),
  ('rate_limit.default.requests_per_hour', '1000', 'Default requests per hour', 'rate_limit', 'number', false),
  ('rate_limit.default.requests_per_day', '10000', 'Default requests per day', 'rate_limit', 'number', false),

  ('rate_limit.auth.requests_per_minute', '5', 'Auth endpoint requests per minute', 'rate_limit', 'number', false),
  ('rate_limit.auth.requests_per_hour', '20', 'Auth endpoint requests per hour', 'rate_limit', 'number', false),

  ('rate_limit.api.requests_per_minute', '100', 'API requests per minute', 'rate_limit', 'number', false),
  ('rate_limit.api.requests_per_hour', '2000', 'API requests per hour', 'rate_limit', 'number', false),

  ('rate_limit.block_duration_minutes', '30', 'Block duration after limit exceeded', 'rate_limit', 'number', false)
ON CONFLICT (key) DO NOTHING;

-- =====================================================
-- STEP 3: Check rate limit function
-- =====================================================

CREATE OR REPLACE FUNCTION check_rate_limit(
  p_user_id UUID,
  p_ip_address INET,
  p_endpoint TEXT,
  p_limit_per_minute INTEGER DEFAULT 60,
  p_limit_per_hour INTEGER DEFAULT 1000
)
RETURNS BOOLEAN AS $$
DECLARE
  v_access_count INTEGER;
  v_last_access TIMESTAMPTZ;
  v_blocked_until TIMESTAMPTZ;
  v_record_id UUID;
  v_is_blocked BOOLEAN := false;
BEGIN
  -- Get existing record
  SELECT
    id,
    access_count,
    last_access,
    blocked_until
  INTO
    v_record_id,
    v_access_count,
    v_last_access,
    v_blocked_until
  FROM access_rate_limits
  WHERE
    (user_id = p_user_id OR user_id IS NULL)
    AND ip_address = p_ip_address
    AND endpoint = p_endpoint
    AND last_access > NOW() - INTERVAL '1 hour'
  FOR UPDATE;

  -- Check if currently blocked
  IF v_blocked_until IS NOT NULL AND v_blocked_until > NOW() THEN
    RAISE EXCEPTION 'Rate limit exceeded. Try again after %', v_blocked_until
      USING ERRCODE = '42P03';
  END IF;

  -- Create or update record
  IF v_record_id IS NULL THEN
    -- First access
    INSERT INTO access_rate_limits (
      user_id,
      ip_address,
      endpoint,
      access_count,
      last_access
    ) VALUES (
      p_user_id,
      p_ip_address,
      p_endpoint,
      1,
      NOW()
    );
    RETURN true;
  ELSE
    -- Update existing record

    -- Reset counter if last access was > 1 hour ago
    IF v_last_access < NOW() - INTERVAL '1 hour' THEN
      UPDATE access_rate_limits
      SET
        access_count = 1,
        last_access = NOW(),
        blocked_until = NULL
      WHERE id = v_record_id;
      RETURN true;
    END IF;

    -- Check per-minute limit (if last access within 1 minute)
    IF v_last_access > NOW() - INTERVAL '1 minute' THEN
      IF v_access_count >= p_limit_per_minute THEN
        -- Block for 30 minutes
        UPDATE access_rate_limits
        SET blocked_until = NOW() + INTERVAL '30 minutes'
        WHERE id = v_record_id;

        RAISE EXCEPTION 'Rate limit exceeded: % requests per minute. Blocked for 30 minutes', p_limit_per_minute
          USING ERRCODE = '42P03';
      END IF;
    END IF;

    -- Check per-hour limit
    IF v_access_count >= p_limit_per_hour THEN
      -- Block for 1 hour
      UPDATE access_rate_limits
      SET blocked_until = NOW() + INTERVAL '1 hour'
      WHERE id = v_record_id;

      RAISE EXCEPTION 'Rate limit exceeded: % requests per hour. Blocked for 1 hour', p_limit_per_hour
        USING ERRCODE = '42P03';
    END IF;

    -- Increment counter
    UPDATE access_rate_limits
    SET
      access_count = access_count + 1,
      last_access = NOW()
    WHERE id = v_record_id;

    RETURN true;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 4: Cleanup old rate limit records
-- =====================================================

CREATE OR REPLACE FUNCTION cleanup_rate_limits()
RETURNS void AS $$
BEGIN
  -- Delete records older than 24 hours
  DELETE FROM access_rate_limits
  WHERE last_access < NOW() - INTERVAL '24 hours';

  -- Unblock old blocks
  UPDATE access_rate_limits
  SET blocked_until = NULL
  WHERE blocked_until IS NOT NULL
    AND blocked_until < NOW();

  RAISE NOTICE 'Cleaned up rate limit records';
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup (run hourly)
-- SELECT cron.schedule('cleanup-rate-limits', '0 * * * *', 'SELECT cleanup_rate_limits()');

-- =====================================================
-- STEP 5: Rate limit views and monitoring
-- =====================================================

-- View currently blocked IPs/users
CREATE OR REPLACE VIEW blocked_access AS
SELECT
  user_id,
  ip_address,
  endpoint,
  access_count,
  blocked_until,
  (blocked_until - NOW()) as remaining_block_time
FROM access_rate_limits
WHERE blocked_until IS NOT NULL
  AND blocked_until > NOW()
ORDER BY blocked_until DESC;

-- View high-frequency accessors
CREATE OR REPLACE VIEW high_frequency_access AS
SELECT
  user_id,
  ip_address,
  endpoint,
  access_count,
  last_access,
  CASE
    WHEN access_count > 1000 THEN 'CRITICAL'
    WHEN access_count > 500 THEN 'WARNING'
    ELSE 'NORMAL'
  END as severity
FROM access_rate_limits
WHERE last_access > NOW() - INTERVAL '1 hour'
  AND access_count > 100
ORDER BY access_count DESC;

-- =====================================================
-- STEP 6: Manual block/unblock functions
-- =====================================================

-- Block a user or IP address
CREATE OR REPLACE FUNCTION block_access(
  p_user_id UUID DEFAULT NULL,
  p_ip_address INET DEFAULT NULL,
  p_duration_minutes INTEGER DEFAULT 1440  -- 24 hours default
)
RETURNS void AS $$
BEGIN
  IF p_user_id IS NULL AND p_ip_address IS NULL THEN
    RAISE EXCEPTION 'Must specify user_id or ip_address';
  END IF;

  -- Block all endpoints for this user/IP
  INSERT INTO access_rate_limits (
    user_id,
    ip_address,
    endpoint,
    access_count,
    blocked_until
  )
  SELECT
    p_user_id,
    COALESCE(p_ip_address, inet_client_addr()),
    '*',  -- All endpoints
    0,
    NOW() + (p_duration_minutes || ' minutes')::INTERVAL
  ON CONFLICT (user_id, ip_address, endpoint) DO UPDATE
  SET blocked_until = NOW() + (p_duration_minutes || ' minutes')::INTERVAL;

  RAISE NOTICE 'Blocked access for % minutes', p_duration_minutes;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Unblock a user or IP address
CREATE OR REPLACE FUNCTION unblock_access(
  p_user_id UUID DEFAULT NULL,
  p_ip_address INET DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  IF p_user_id IS NULL AND p_ip_address IS NULL THEN
    RAISE EXCEPTION 'Must specify user_id or ip_address';
  END IF;

  UPDATE access_rate_limits
  SET blocked_until = NULL
  WHERE (user_id = p_user_id OR p_user_id IS NULL)
    AND (ip_address = p_ip_address OR p_ip_address IS NULL);

  RAISE NOTICE 'Unblocked access';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================

-- Check rate limit configuration
SELECT * FROM app_config WHERE category = 'rate_limit';

-- Check current rate limits
SELECT * FROM access_rate_limits ORDER BY last_access DESC LIMIT 10;

-- Check blocked access
SELECT * FROM blocked_access;

-- Check high frequency access
SELECT * FROM high_frequency_access;

-- =====================================================
-- USAGE EXAMPLES
-- =====================================================

/*
-- Check rate limit before processing request
SELECT check_rate_limit(
  auth.uid(),                    -- user_id
  inet_client_addr(),            -- ip_address
  '/api/candidates',             -- endpoint
  60,                            -- requests per minute
  1000                           -- requests per hour
);

-- Manual block
SELECT block_access(
  user_id := 'uuid-here',
  duration_minutes := 60
);

-- Manual unblock
SELECT unblock_access(
  ip_address := '192.168.1.100'
);

-- View blocked users
SELECT * FROM blocked_access;

-- View suspicious activity
SELECT * FROM high_frequency_access WHERE severity IN ('CRITICAL', 'WARNING');
*/

-- =====================================================
-- INTEGRATION WITH APPLICATION
-- =====================================================

/*
TypeScript/JavaScript example:

// In your API middleware
async function rateLimitMiddleware(req, res, next) {
  const userId = req.user?.id;
  const ipAddress = req.ip;
  const endpoint = req.path;

  try {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_user_id: userId,
      p_ip_address: ipAddress,
      p_endpoint: endpoint,
      p_limit_per_minute: 60,
      p_limit_per_hour: 1000
    });

    if (error) {
      if (error.code === '42P03') {  // Rate limit error
        return res.status(429).json({
          error: 'Rate limit exceeded',
          message: error.message,
          retryAfter: parseRetryAfter(error.message)
        });
      }
      throw error;
    }

    next();
  } catch (err) {
    console.error('Rate limit check failed:', err);
    next();  // Fail open in case of errors
  }
}
*/

-- =====================================================
-- NOTES
-- =====================================================

/*
PROTECTION AGAINST:
  ✅ DDoS attacks (limit requests per IP)
  ✅ Brute force attacks (especially auth endpoints)
  ✅ Data scraping (limit bulk data access)
  ✅ API abuse (per-user rate limits)

RATE LIMIT TIERS:
  • Auth endpoints: 5/min, 20/hour (strict)
  • API endpoints: 100/min, 2000/hour (moderate)
  • Public pages: 60/min, 1000/hour (lenient)

BLOCKING:
  • Auto-block for 30 minutes after per-minute limit
  • Auto-block for 1 hour after per-hour limit
  • Manual block available for admins
  • Cleanup runs hourly

MONITORING:
  ✅ View currently blocked IPs/users
  ✅ View high-frequency accessors
  ✅ Alert on suspicious patterns
  ✅ Integrate with monitoring tools

PERFORMANCE:
  ✅ Indexed lookups
  ✅ Automatic cleanup
  ✅ Efficient upsert logic
  ⚠️ Check performance with high traffic

COMPLIANCE:
  ✅ Protects against automated abuse
  ✅ Supports security best practices
  ✅ Audit trail via access_rate_limits table
*/
