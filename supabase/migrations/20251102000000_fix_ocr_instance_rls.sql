-- =====================================================
-- Fix OCR Instance RLS Policies
-- =====================================================
-- Purpose: Allow admin users to manage all OCR instances
-- Issue: Current policy only allows users to manage their own instances
-- Fix: Add admin check to allow full CRUD for admin/hr_admin users
-- Date: 2025-11-02
-- =====================================================

BEGIN;

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Users can manage their OCR instance configs" ON public.ocr_instance_configs;

-- Create new policy that allows:
-- 1. Users to manage their own instances
-- 2. Admin/HR Admin users to manage ALL instances
CREATE POLICY "Users and admins can manage OCR instance configs"
  ON public.ocr_instance_configs FOR ALL
  TO authenticated
  USING (
    created_by = auth.uid() OR  -- Users can manage their own
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'hr_admin')  -- Admins can manage all
    )
  );

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================
DO $$ BEGIN
    RAISE NOTICE '✅ OCR instance RLS policies updated successfully!';
    RAISE NOTICE '📋 Changes:';
    RAISE NOTICE '  - Users can manage their own OCR instances';
    RAISE NOTICE '  - Admin/HR Admin users can manage ALL OCR instances';
    RAISE NOTICE '  - Delete and toggle enabled now work for admin users';
END $$;
