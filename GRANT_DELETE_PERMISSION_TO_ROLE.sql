-- ===========================================================================
-- 🛡️ GRANT DELETE PERMISSION TO A SPECIFIC ROLE (FIXED)
-- ===========================================================================
-- Use this script to grant 'mobile_scanner.delete' permission to any role.
-- Change 'YOUR_ROLE_CODE_HERE' to the role code you want (e.g., 'manager', 'leader', 'hr_staff').
-- ===========================================================================

DO $$
DECLARE
    -- 👇 CHANGE THIS VALUE to the role code you want to grant permission to
    v_target_role_code TEXT := 'YOUR_ROLE_CODE_HERE'; 
    
    v_permission_id UUID;
    v_role_id UUID;
    v_role_code_iter TEXT; -- New variable for the loop to avoid UUID mismatch
BEGIN
    -- 1. Get Permission ID
    SELECT id INTO v_permission_id FROM permissions WHERE code = 'mobile_scanner.delete';
    
    IF v_permission_id IS NULL THEN
        RAISE NOTICE 'Permission mobile_scanner.delete not found. Please run CONFIGURE_DELETION_PERMISSIONS.sql first.';
        RETURN;
    END IF;

    -- 2. Get Role ID
    SELECT id INTO v_role_id FROM roles WHERE code = v_target_role_code;
    
    IF v_role_id IS NULL THEN
        RAISE NOTICE 'Role % not found. Please check the role code.', v_target_role_code;
        -- List available roles to help user
        RAISE NOTICE 'Available roles:';
        FOR v_role_code_iter IN SELECT code FROM roles LOOP
            RAISE NOTICE '- %', v_role_code_iter;
        END LOOP;
        RETURN;
    END IF;

    -- 3. Grant Permission
    INSERT INTO role_permissions (role_id, permission_id)
    VALUES (v_role_id, v_permission_id)
    ON CONFLICT (role_id, permission_id) DO NOTHING;
    
    RAISE NOTICE '✅ Successfully granted "mobile_scanner.delete" to role "%"', v_target_role_code;
END $$;
