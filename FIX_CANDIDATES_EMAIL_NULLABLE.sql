/**
 * =============================================================================
 * FIX: Candidates Email 400 Error - Make Email Field Nullable
 * =============================================================================
 *
 * ⚠️ CHẠY FILE NÀY ĐỂ SỬA LỖI 400 KHI EDIT ỨNG VIÊN
 *
 * Copy TOÀN BỘ file này → Paste vào Supabase SQL Editor → RUN
 *
 * Dashboard: https://gfsokdunlgahmjdarwaf.supabase.co
 * SQL Editor → + New query → Paste → RUN
 *
 * =============================================================================
 * VẤN ĐỀ:
 * - Database yêu cầu email NOT NULL
 * - Frontend cho phép email để trống (optional)
 * - Khi edit ứng viên mà không điền email → Lỗi 400
 *
 * GIẢI PHÁP:
 * - Cho phép email có thể NULL
 * - Vẫn giữ UNIQUE constraint (không cho trùng email)
 * - Cho phép nhiều ứng viên không có email
 * =============================================================================
 */

-- Step 1: Drop the existing UNIQUE constraint on email (if exists)
DO $$
BEGIN
  -- Drop candidates_email_key constraint
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'candidates_email_key'
    AND table_name = 'candidates'
  ) THEN
    ALTER TABLE candidates DROP CONSTRAINT candidates_email_key;
    RAISE NOTICE '✓ Dropped candidates_email_key constraint';
  END IF;

  -- Also check for other email unique constraints
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'candidates_email_unique'
    AND table_name = 'candidates'
  ) THEN
    ALTER TABLE candidates DROP CONSTRAINT candidates_email_unique;
    RAISE NOTICE '✓ Dropped candidates_email_unique constraint';
  END IF;
END $$;

-- Step 2: Make email column nullable
ALTER TABLE candidates
ALTER COLUMN email DROP NOT NULL;

-- Step 3: Create a UNIQUE index that allows multiple NULL values
-- This ensures email must be unique if provided, but allows multiple NULL/empty values
DROP INDEX IF EXISTS candidates_email_unique_idx;
CREATE UNIQUE INDEX candidates_email_unique_idx
ON candidates (email)
WHERE email IS NOT NULL AND email != '';

-- Step 4: Add comment to document this change
COMMENT ON COLUMN candidates.email IS 'Candidate email address (optional, but must be unique if provided)';

-- =============================================================================
-- Verification
-- =============================================================================

DO $$
DECLARE
  v_is_nullable TEXT;
  v_unique_index_exists BOOLEAN;
BEGIN
  -- Check if email is now nullable
  SELECT c.is_nullable INTO v_is_nullable
  FROM information_schema.columns c
  WHERE c.table_name = 'candidates'
  AND c.column_name = 'email';

  -- Check if unique index exists
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'candidates_email_unique_idx'
  ) INTO v_unique_index_exists;

  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '✅ MIGRATION COMPLETED SUCCESSFULLY';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Verification:';
  RAISE NOTICE '   Email is nullable: %', CASE WHEN v_is_nullable = 'YES' THEN 'YES ✅' ELSE 'NO ❌' END;
  RAISE NOTICE '   Unique index exists: %', CASE WHEN v_unique_index_exists THEN 'YES ✅' ELSE 'NO ❌' END;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Changes made:';
  RAISE NOTICE '   ✓ Email field is now OPTIONAL (nullable)';
  RAISE NOTICE '   ✓ Email must be UNIQUE if provided';
  RAISE NOTICE '   ✓ Multiple NULL/empty emails are allowed';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Next steps:';
  RAISE NOTICE '   1. Thử edit ứng viên mà không điền email';
  RAISE NOTICE '   2. Verify không còn lỗi 400';
  RAISE NOTICE '   3. Test thêm/sửa ứng viên với email giống nhau (phải báo lỗi)';
  RAISE NOTICE '';
  RAISE NOTICE '=================================================================';
  RAISE NOTICE '';
END $$;
