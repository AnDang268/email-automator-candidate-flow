-- Add Wiki Analytics permission to the system
-- Target user: lethikimyen7347@no-email.local (ec4e22a4-1038-450e-b2a8-09d892a35fec)

-- 1. Insert the permission if it doesn't exist
INSERT INTO public.permissions (code, name, path, module, level, is_active)
VALUES ('wiki_analytics', 'Wiki Analytics', 'company_wiki.admin.analytics', 'company_wiki', 2, true)
ON CONFLICT (path) DO NOTHING;

-- 2. Grant to roles that already have Wiki Admin View
INSERT INTO public.role_permissions (role_id, permission_id, granted)
SELECT rp.role_id, p_new.id, true
FROM public.role_permissions rp
JOIN public.permissions p_old ON rp.permission_id = p_old.id
CROSS JOIN (SELECT id FROM public.permissions WHERE path = 'company_wiki.admin.analytics') p_new
WHERE p_old.path = 'company_wiki.admin.view'
ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

-- 3. Grant specifically to lethikimyen
INSERT INTO public.user_permissions (user_id, permission_id, granted)
SELECT 'ec4e22a4-1038-450e-b2a8-09d892a35fec'::uuid, id, true
FROM public.permissions 
WHERE path = 'company_wiki.admin.analytics'
ON CONFLICT (user_id, permission_id) DO UPDATE SET granted = true;

-- 4. Rebuild roles JSON permissions as a precaution
-- This ensures the UI update is immediate if they refresh
SELECT rebuild_role_permissions_jsonb(id) FROM public.roles;
