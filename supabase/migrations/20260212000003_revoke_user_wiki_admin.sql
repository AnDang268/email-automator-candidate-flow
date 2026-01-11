DO $$
DECLARE
    v_user_role_id UUID;
    v_wiki_admin_module TEXT := 'company_wiki';
BEGIN
    -- Get 'user' role ID
    SELECT id INTO v_user_role_id FROM roles WHERE code = 'user';

    IF v_user_role_id IS NOT NULL THEN
        -- Revoke ALL permissions related to 'company_wiki' module from 'user' role
        DELETE FROM role_permissions
        WHERE role_id = v_user_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE module = v_wiki_admin_module
        );
        
        RAISE NOTICE '✅ Revoked % permissions from user role', v_wiki_admin_module;

        -- Also ensure 'wiki' module EDIT permissions are revoked (if any)
        -- 'wiki' view is fine (public), but edit is admin only.
        DELETE FROM role_permissions
        WHERE role_id = v_user_role_id
        AND permission_id IN (
            SELECT id FROM permissions 
            WHERE module = 'wiki' 
            AND (metadata->>'action' = 'edit' OR code LIKE '%.edit%')
        );

        RAISE NOTICE '✅ Revoked wiki.edit permissions from user role';
    ELSE
        RAISE NOTICE '⚠️ Role "user" not found, skipping revocation';
    END IF;
END $$;
