-- Fix RLS for docsign_audit_logs (Allow INSERT for authenticated users)
DROP POLICY IF EXISTS "docsign_audit_insert" ON public.docsign_audit_logs;
CREATE POLICY "docsign_audit_insert" ON public.docsign_audit_logs
FOR INSERT TO authenticated
WITH CHECK (true);

-- Ensure docsign_documents is readable by anyone with a valid token (Logic handled in app, but RLS needs to allow)
-- For now, allow authenticated and anonymous to select if needed, or refine to match public access
DROP POLICY IF EXISTS "docsign_document_read" ON public.docsign_documents;
CREATE POLICY "docsign_document_read" ON public.docsign_documents
FOR SELECT TO authenticated, anon
USING (true);

-- Ensure docsign_signers is fully accessible for signing
DROP POLICY IF EXISTS "docsign_signer_all" ON public.docsign_signers;
CREATE POLICY "docsign_signer_all" ON public.docsign_signers
FOR ALL TO authenticated, anon
USING (true)
WITH CHECK (true);

-- Add INSERT policy for docsign_documents if missing for admins
DROP POLICY IF EXISTS "docsign_document_admin_all" ON public.docsign_documents;
CREATE POLICY "docsign_document_admin_all" ON public.docsign_documents
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
);
