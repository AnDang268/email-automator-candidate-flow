-- Fix HR Actions Foreign Key Constraint
-- Create missing hr_action_types table and establish proper foreign key relationship

-- Create hr_action_types table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.hr_action_types (
    action_type TEXT PRIMARY KEY,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default action types
INSERT INTO public.hr_action_types (action_type, description, is_active, sort_order)
VALUES
    ('EMAIL_SENT', 'Email „ ∞„c gÌi', true, 1),
    ('STATUS_CHANGE', 'Thay ’i tr°ng th·i Èng viÍn', true, 2),
    ('INTERVIEW_SCHEDULED', 'LÍn lÀch phœng v•n', true, 3),
    ('OFFER_MADE', '∞a ra l›i m›i l‡m vi«c', true, 4),
    ('APPLICATION_REVIEWED', '„ xem xÈt h” s°', true, 5),
    ('OTHER', 'Kh·c', true, 99)
ON CONFLICT (action_type) DO NOTHING;

-- Update any hr_actions with invalid action_type to default
UPDATE public.hr_actions
SET action_type = 'APPLICATION_REVIEWED'
WHERE action_type NOT IN (SELECT action_type FROM public.hr_action_types);

-- Add foreign key constraint to hr_actions table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'hr_actions_action_type_fkey'
        AND table_name = 'hr_actions'
    ) THEN
        ALTER TABLE public.hr_actions
        ADD CONSTRAINT hr_actions_action_type_fkey
        FOREIGN KEY (action_type) REFERENCES public.hr_action_types(action_type);
    END IF;
END $$;

-- Enable RLS on hr_action_types
ALTER TABLE public.hr_action_types ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read action types
CREATE POLICY "Authenticated read hr_action_types"
ON public.hr_action_types FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

-- Admin users can manage action types
CREATE POLICY "Admin users can manage hr_action_types"
ON public.hr_action_types FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'hr_admin')
    )
);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_hr_action_types_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_hr_action_types_updated_at_trigger
    BEFORE UPDATE ON public.hr_action_types
    FOR EACH ROW EXECUTE FUNCTION update_hr_action_types_updated_at();

-- Add helpful comment
COMMENT ON TABLE public.hr_action_types IS 'Master data table for HR action types used in hr_actions table';