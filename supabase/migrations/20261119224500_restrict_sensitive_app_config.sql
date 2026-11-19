-- Limit client access to sensitive app_config values such as SMTP/API secrets.
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  policy_record RECORD;
BEGIN
  FOR policy_record IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'app_config'
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON public.app_config',
      policy_record.policyname
    );
  END LOOP;
END;
$$;

CREATE POLICY "app_config_read_non_sensitive_authenticated"
  ON public.app_config
  FOR SELECT
  TO authenticated
  USING (
    COALESCE(is_encrypted, false) = false
    AND key <> 'smtp_accounts'
    AND lower(COALESCE(key, '')) !~ '(password|secret|token|api[_-]?key|credential|private[_-]?key)'
  );

CREATE POLICY "app_config_read_public_non_sensitive"
  ON public.app_config
  FOR SELECT
  TO anon
  USING (
    is_public = true
    AND COALESCE(is_encrypted, false) = false
    AND key <> 'smtp_accounts'
    AND lower(COALESCE(key, '')) !~ '(password|secret|token|api[_-]?key|credential|private[_-]?key)'
  );

CREATE POLICY "app_config_manage_admin"
  ON public.app_config
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.is_active IS DISTINCT FROM false
        AND (
          p.role IN ('admin', 'super_admin', 'hr_admin')
          OR p.role_code IN ('super_admin', 'hr_admin')
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.is_active IS DISTINCT FROM false
        AND (
          p.role IN ('admin', 'super_admin', 'hr_admin')
          OR p.role_code IN ('super_admin', 'hr_admin')
        )
    )
  );

-- Rollback: restore only reviewed, role-scoped policies; never restore the
-- legacy unrestricted app_config SELECT policy.
