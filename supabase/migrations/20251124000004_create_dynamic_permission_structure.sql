-- ===========================================================================
-- DYNAMIC PERMISSION STRUCTURE RPC
-- ===========================================================================
-- Returns permission structure dynamically from database
-- No more hardcoded granularPermissionStructure!
-- ===========================================================================

-- Function to get full permission tree structure for UI
CREATE OR REPLACE FUNCTION get_permission_structure()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result JSONB := '{}'::jsonb;
    module_record RECORD;
    page_record RECORD;
    tab_record RECORD;
    action_record RECORD;
    module_obj JSONB;
    page_obj JSONB;
    tab_obj JSONB;
    actions_arr JSONB;
BEGIN
    -- Get all modules (level 0)
    FOR module_record IN
        SELECT
            code,
            name,
            path,
            metadata
        FROM permissions
        WHERE level = 0
        AND is_active = true
        ORDER BY (metadata->>'ui_order')::int NULLS LAST, code
    LOOP
        module_obj := jsonb_build_object(
            'code', module_record.code,
            'label', COALESCE(module_record.metadata->>'ui_label', module_record.name),
            'pages', '{}'::jsonb
        );

        -- Get pages for this module (level 1 or 2, parent_id = module.id)
        FOR page_record IN
            SELECT DISTINCT
                SPLIT_PART(path, '.', 2) as page_key,
                MIN(name) as name,
                (array_agg(metadata))[1] as metadata  -- FIX: Use array_agg instead of MIN for JSONB
            FROM permissions
            WHERE path LIKE module_record.path || '.%'
            AND level >= 1
            AND is_active = true
            GROUP BY SPLIT_PART(path, '.', 2)
            ORDER BY SPLIT_PART(path, '.', 2)
        LOOP
            -- Check if page has tabs (3-level path) or just actions (2-level path)
            IF EXISTS (
                SELECT 1 FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
                AND is_active = true
            ) THEN
                -- Page has tabs
                page_obj := jsonb_build_object('tabs', '{}'::jsonb);

                -- Get tabs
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
                    -- Get actions for this tab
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
                -- Page has direct actions (no tabs)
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

            module_obj := jsonb_set(
                module_obj,
                ARRAY['pages', page_record.page_key],
                page_obj
            );
        END LOOP;

        -- Add module to result (use code as key, not path)
        result := jsonb_set(
            result,
            ARRAY[module_record.code],
            module_obj
        );
    END LOOP;

    RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_permission_structure() TO authenticated;

COMMENT ON FUNCTION get_permission_structure IS 'Returns dynamic permission structure for UI rendering - NO HARDCODING!';

-- Function to get all permissions list (flat)
CREATE OR REPLACE FUNCTION get_all_permissions_list()
RETURNS TABLE(
    id UUID,
    code TEXT,
    name TEXT,
    path TEXT,
    module TEXT,
    level INTEGER,
    parent_id UUID,
    metadata JSONB,
    is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.code,
        p.name,
        p.path,
        p.module,
        p.level,
        p.parent_id,
        p.metadata,
        p.is_active
    FROM permissions p
    WHERE p.is_active = true
    ORDER BY
        p.module,
        p.level,
        (p.metadata->>'ui_order')::int NULLS LAST,
        p.path;
END;
$$;

GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

COMMENT ON FUNCTION get_all_permissions_list IS 'Returns all active permissions in flat list format';

-- Test the function
DO $$
DECLARE
    structure JSONB;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'TESTING DYNAMIC PERMISSION STRUCTURE';
    RAISE NOTICE '==========================================';

    SELECT get_permission_structure() INTO structure;

    RAISE NOTICE 'Permission structure generated:';
    RAISE NOTICE '%', jsonb_pretty(structure);

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'SUCCESS: Dynamic structure created!';
    RAISE NOTICE '==========================================';
END $$;
