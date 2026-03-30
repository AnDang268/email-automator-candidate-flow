-- ================================================================
-- MIGRATION: Create DocSign Templates and Field Mapping
-- ================================================================

-- 1. Create Templates Table
CREATE TABLE IF NOT EXISTS public.docsign_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'general', -- e.g., 'hr', 'asset', 'admin', 'finance'
    description TEXT,
    content_html TEXT NOT NULL,
    field_definitions JSONB DEFAULT '[]', -- List of {key, label, type, source, placeholder, required}
    is_active BOOLEAN DEFAULT true,
    is_system BOOLEAN DEFAULT false,
    
    -- Contextual Mapping
    context_tags TEXT[] DEFAULT '{}', -- e.g., ['asset', 'employee']

    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enhance Documents Table
ALTER TABLE public.docsign_documents 
ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.docsign_templates(id),
ADD COLUMN IF NOT EXISTS filled_data JSONB DEFAULT '{}';

-- 3. Indexes
CREATE INDEX IF NOT EXISTS idx_docsign_templates_category ON public.docsign_templates(category);
CREATE INDEX IF NOT EXISTS idx_docsign_docs_template ON public.docsign_documents(template_id);
CREATE INDEX IF NOT EXISTS idx_docsign_templates_context ON public.docsign_templates USING gin (context_tags);

-- 4. RLS
ALTER TABLE public.docsign_templates ENABLE ROW LEVEL SECURITY;

-- Policies for Admin (HR Admin, Admin, Super Admin)
CREATE POLICY "docsign_templates_admin_all" ON public.docsign_templates
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
);

-- Policy for shared/active templates (regular users can read only active templates)
CREATE POLICY "docsign_templates_read_active" ON public.docsign_templates
FOR SELECT TO authenticated
USING (is_active = true);

-- 5. Auto-update updated_at for templates
CREATE TRIGGER trigger_update_docsign_templates_updated_at
BEFORE UPDATE ON public.docsign_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_docsign_updated_at();

-- 6. Initial Seed (Handover Template Example)
-- If there's an existing handover template, we would migrate it here.
-- For now, we'll keep it empty or as a placeholder.
