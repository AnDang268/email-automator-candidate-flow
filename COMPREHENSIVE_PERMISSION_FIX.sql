-- ===========================================================================
-- 🔧 COMPREHENSIVE PERMISSION SYSTEM FIX
-- ===========================================================================
-- This script fixes both the "Personal Permission List" loading error AND
-- the "path element at position 1 is null" error in the permission manager.
-- ===========================================================================

-- 1. CLEANUP INVALID DATA (Root cause of "path element is null")
-- Delete any permissions with NULL/Empty paths or invalid levels that might crash the recursive builder
DELETE FROM permissions
WHERE path IS NULL OR path = '';

-- Ensure no level 0 items have parent_id (should be roots)
UPDATE permissions SET parent_id = NULL
WHERE level = 0 AND parent_id IS NOT NULL;

-- 1.1 CLEANUP DUPLICATES (Báo cáo Kiểm Kho)
DO $do$
DECLARE
    v_keep_id UUID;
    v_dup_record RECORD;
BEGIN
    -- Find if there are duplicates for 'Báo cáo Kiểm Kho' at level 0
    FOR v_dup_record IN 
        SELECT name, count(*) 
        FROM permissions 
        WHERE level = 0 AND is_active = true
        GROUP BY name 
        HAVING count(*) > 1
    LOOP
        -- If 'Báo cáo Kiểm Kho' is duplicated
        IF v_dup_record.name = 'Báo cáo Kiểm Kho' THEN
            -- Try to find the 'correct' one (code = 'inventory_report')
            SELECT id INTO v_keep_id
            FROM permissions
            WHERE name = 'Báo cáo Kiểm Kho' 
            AND level = 0
            AND code = 'inventory_report'
            LIMIT 1;

            -- If strict code match failed, just pick the first one
            IF v_keep_id IS NULL THEN
                SELECT id INTO v_keep_id
                FROM permissions
                WHERE name = 'Báo cáo Kiểm Kho' 
                AND level = 0
                LIMIT 1;
            END IF;

            -- Delete the others
            DELETE FROM permissions
            WHERE name = 'Báo cáo Kiểm Kho'
            AND level = 0
            AND id != v_keep_id;
            
            RAISE NOTICE 'Cleaned up duplicate Báo cáo Kiểm Kho permissions, keeping ID: %', v_keep_id;
        END IF;
    END LOOP;
END $do$;

-- 2. FIX `get_permission_structure` RPC (Robust against NULLs)
CREATE OR REPLACE FUNCTION get_permission_structure()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $func$
DECLARE
    result JSONB := '{}'::jsonb;
    module_record RECORD;
    page_record RECORD;
    tab_record RECORD;
    module_obj JSONB;
    page_obj JSONB;
    actions_arr JSONB;
BEGIN
    -- Get all modules (level 0) - STRICTLY WHERE PATH IS NOT NULL
    FOR module_record IN
        SELECT code, name, path, metadata
        FROM permissions
        WHERE level = 0 
        AND is_active = true
        AND path IS NOT NULL 
        AND path != ''
        ORDER BY (metadata->>'ui_order')::int NULLS LAST, code
    LOOP
        module_obj := jsonb_build_object(
            'code', module_record.code,
            'label', COALESCE(module_record.metadata->>'ui_label', module_record.name),
            'pages', '{}'::jsonb
        );

        -- Get pages (level >= 1)
        FOR page_record IN
            SELECT DISTINCT
                SPLIT_PART(path, '.', 2) as page_key,
                MIN(name) as name
            FROM permissions
            WHERE path LIKE module_record.path || '.%'
            AND level >= 1
            AND is_active = true
            AND path IS NOT NULL
            GROUP BY SPLIT_PART(path, '.', 2)
            ORDER BY SPLIT_PART(path, '.', 2)
        LOOP
            -- Skip empty page keys (safety check)
            IF page_record.page_key IS NULL OR page_record.page_key = '' THEN
                CONTINUE;
            END IF;

            -- Check for tabs (3+ levels)
            IF EXISTS (
                SELECT 1 FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
                AND is_active = true
            ) THEN
                -- Page has tabs
                page_obj := jsonb_build_object('tabs', '{}'::jsonb);

                FOR tab_record IN
                    SELECT DISTINCT
                        SPLIT_PART(path, '.', 3) as tab_key,
                        MIN(name) as name
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
                    AND is_active = true
                    AND SPLIT_PART(path, '.', 3) != ''
                    GROUP BY SPLIT_PART(path, '.', 3)
                    ORDER BY SPLIT_PART(path, '.', 3)
                LOOP
                    -- Get actions
                    SELECT jsonb_agg(SPLIT_PART(path, '.', 4) ORDER BY path)
                    INTO actions_arr
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.' || tab_record.tab_key || '.%'
                    AND is_active = true;

                    page_obj := jsonb_set(
                        page_obj,
                        ARRAY['tabs', tab_record.tab_key],
                        jsonb_build_object(
                            'label', tab_record.name,
                            'actions', COALESCE(actions_arr, '[]'::jsonb)
                        )
                    );
                END LOOP;
            ELSE
                -- Direct actions
                SELECT jsonb_agg(SPLIT_PART(path, '.', 3) ORDER BY path)
                INTO actions_arr
                FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                AND ARRAY_LENGTH(string_to_array(path, '.'), 1) = 3
                AND is_active = true;

                page_obj := jsonb_build_object(
                    'label', page_record.name,
                    'actions', COALESCE(actions_arr, '[]'::jsonb)
                );
            END IF;

            -- Safe insert into module
            module_obj := jsonb_set(
                module_obj,
                ARRAY['pages', page_record.page_key],
                page_obj
            );
        END LOOP;

        -- Safe insert into result
        result := jsonb_set(
            result,
            ARRAY[module_record.path],
            module_obj
        );
    END LOOP;

    RETURN result;
END;
$func$;

-- 3. FIX `get_user_permission_overrides` RPC (Robust against Joins/Nulls)
CREATE OR REPLACE FUNCTION get_user_permission_overrides(p_user_id UUID)
RETURNS TABLE(
    permission_code TEXT,
    permission_name TEXT,
    permission_path TEXT,
    granted BOOLEAN,
    granted_by_email TEXT,
    granted_at TIMESTAMP,
    expires_at TIMESTAMP,
    reason TEXT,
    is_expired BOOLEAN
) AS $func$
BEGIN
    RETURN QUERY
    SELECT
        p.code,
        p.name,
        p.path,
        up.granted,
        COALESCE(
            (SELECT u.email FROM auth.users u WHERE u.id = up.granted_by),
            'Unknown'::text
        ) as granted_by_email,
        up.granted_at,
        up.expires_at,
        up.reason,
        (up.expires_at IS NOT NULL AND up.expires_at < NOW()) as is_expired
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    WHERE up.user_id = p_user_id
    ORDER BY up.granted_at DESC;
END;
$func$ LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp';

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_permission_structure() TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_permission_overrides(UUID) TO authenticated;
