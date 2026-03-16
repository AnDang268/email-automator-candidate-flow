-- ================================================================
-- MIGRATION: Create DocSign (e-Signature) Infrastructure
-- ================================================================
-- Aligned with docsign_wiki_integration.md
-- ================================================================

-- 1. Create Documents Table (Drafting & Signing State)
CREATE TABLE IF NOT EXISTS public.docsign_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    doc_number VARCHAR(100), -- VD: TB/02/2026/KTT
    subject TEXT, -- Trích yếu
    recipients TEXT, -- Kính gửi
    category VARCHAR(50) DEFAULT 'announcement', -- announcement, decision, policy...
    content_html TEXT, -- Normalized A4 HTML content
    content_hash VARCHAR(64), -- SHA-256 for integrity

    -- Status: draft, pending, in_progress, completed, rejected, expired
    status VARCHAR(20) DEFAULT 'draft',
    
    expiry_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    -- Files
    signed_pdf_url TEXT,
    signed_pdf_path TEXT, -- storage path
    
    -- Wiki Integration
    wiki_published BOOLEAN DEFAULT false,
    wiki_published_at TIMESTAMPTZ,
    wiki_slug TEXT UNIQUE,
    wiki_tags TEXT[] DEFAULT '{}',
    wiki_category TEXT,
    wiki_scope VARCHAR(10) DEFAULT 'internal', -- internal / public

    -- Audit
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Signers Table
CREATE TABLE IF NOT EXISTS public.docsign_signers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES public.docsign_documents(id) ON DELETE CASCADE,
    signer_id UUID REFERENCES auth.users(id), -- optional if external
    signer_email TEXT,
    signer_name TEXT NOT NULL,
    signer_role TEXT, -- e.g., 'Giám đốc', 'HR Manager'
    signer_order INTEGER DEFAULT 1,
    
    -- Status: pending, viewed, signed, declined
    status VARCHAR(20) DEFAULT 'pending',
    
    -- Signature Data
    method VARCHAR(20), -- draw, type, upload
    signature_data TEXT, -- base64 image or signature text
    signature_url TEXT, -- URL if stored as file
    
    signed_at TIMESTAMPTZ,
    ip_address TEXT,
    user_agent TEXT,
    consent_given BOOLEAN DEFAULT false,
    decline_reason TEXT,
    
    token TEXT UNIQUE -- Link-to-sign token
);

-- 3. Create Audit Logs Table
CREATE TABLE IF NOT EXISTS public.docsign_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES public.docsign_documents(id) ON DELETE CASCADE,
    event_type VARCHAR(50), -- CREATED, SENT, VIEWED, SIGNED, DECLINED, PUBLISHED, DOWNLOADED
    actor_id UUID REFERENCES auth.users(id),
    actor_name TEXT,
    actor_ip TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_docsign_docs_status ON public.docsign_documents(status);
CREATE INDEX IF NOT EXISTS idx_docsign_docs_wiki ON public.docsign_documents(wiki_published);
CREATE INDEX IF NOT EXISTS idx_docsign_signers_doc ON public.docsign_signers(document_id);
CREATE INDEX IF NOT EXISTS idx_docsign_audit_doc ON public.docsign_audit_logs(document_id);

-- RLS
ALTER TABLE public.docsign_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.docsign_signers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.docsign_audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies for Admin (HR Admin, Admin, Super Admin)
CREATE POLICY "docsign_admin_all" ON public.docsign_documents
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
);

CREATE POLICY "docsign_signer_all" ON public.docsign_signers
FOR ALL TO authenticated, anon
USING (true)
WITH CHECK (true); -- Public access controlled by tokens in application logic

CREATE POLICY "docsign_audit_read" ON public.docsign_audit_logs
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_docsign_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_docsign_updated_at
BEFORE UPDATE ON public.docsign_documents
FOR EACH ROW
EXECUTE FUNCTION public.update_docsign_updated_at();
