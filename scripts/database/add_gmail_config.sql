-- Add Gmail SMTP credentials to app_config table
-- Run this in Supabase Dashboard SQL Editor

-- Insert Gmail username (email)
INSERT INTO public.app_config (
    key, 
    value, 
    description, 
    category, 
    data_type, 
    is_encrypted, 
    is_public, 
    is_active
) VALUES (
    'email.smtp.gmail.user',
    'nhansu@kienthanhtin.com',
    'Gmail SMTP username (email address)',
    'email',
    'string',
    false,
    false,
    true
) ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = NOW();

-- Insert Gmail App Password (encrypted for security)
INSERT INTO public.app_config (
    key, 
    encrypted_value, 
    description, 
    category, 
    data_type, 
    is_encrypted, 
    is_public, 
    is_active
) VALUES (
    'email.smtp.gmail.password',
    'zkhc fsfr hpwi osrg',
    'Gmail SMTP App Password',
    'email',
    'string',
    true,
    false,
    true
) ON CONFLICT (key) DO UPDATE SET
    encrypted_value = EXCLUDED.encrypted_value,
    updated_at = NOW();

-- Insert SMTP host
INSERT INTO public.app_config (
    key, 
    value, 
    description, 
    category, 
    data_type, 
    is_encrypted, 
    is_public, 
    is_active
) VALUES (
    'email.smtp.gmail.host',
    'smtp.gmail.com',
    'Gmail SMTP server host',
    'email',
    'string',
    false,
    false,
    true
) ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = NOW();

-- Insert SMTP port
INSERT INTO public.app_config (
    key, 
    value, 
    description, 
    category, 
    data_type, 
    is_encrypted, 
    is_public, 
    is_active
) VALUES (
    'email.smtp.gmail.port',
    '587',
    'Gmail SMTP server port',
    'email',
    'string',
    false,
    false,
    true
) ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = NOW();

-- Verify the configs were added
SELECT 
    key, 
    CASE 
        WHEN is_encrypted THEN '[ENCRYPTED]'
        ELSE value 
    END as display_value,
    description,
    is_active
FROM public.app_config 
WHERE key LIKE 'email.smtp.gmail.%'
ORDER BY key;