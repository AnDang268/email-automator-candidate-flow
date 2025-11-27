-- Fix get_permission_structure to only return modules with REAL granular structure
-- Basic modules (users, assets, etc.) should NOT appear in this function's output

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
    -- 🔧 FIX: Only get modules that have ACTUAL granular structure
    -- A module has granular structure if it has permissions with 3+ levels (module.page.action or deeper)
    -- Basic modules only have 2 levels (module.action) - should be excluded

    FOR module_record IN
        SELECT DISTINCT
            p1.code,
            p1.name,
            p1.path,
            p1.metadata
        FROM permissions p1
        WHERE p1.level = 0
        AND p1.is_active = true
        -- Only include modules that have at least one permission with 3+ level path
        AND EXISTS (
            SELECT 1 FROM permissions p2
            WHERE p2.path LIKE p1.path || '.%.%'  -- At least 3 levels (module.page.action)
            AND p2.is_active = true
        )
        ORDER BY (p1.metadata->>'ui_order')::int NULLS LAST, p1.code
    LOOP
        module_obj := jsonb_build_object(
            'code', module_record.code,
            'label', COALESCE(module_record.metadata->>'ui_label', module_record.name),
            'pages', '{}'::jsonb
        );

        -- Get pages for this module (level 1, which are actual pages, not actions)
        FOR page_record IN
            SELECT DISTINCT
                SPLIT_PART(path, '.', 2) as page_key,
                MIN(name) as name,
                (array_agg(metadata ORDER BY path))[1] as metadata
            FROM permissions
            WHERE path LIKE module_record.path || '.%.%'  -- At least 3 levels
            AND level >= 1
            AND is_active = true
            -- Ensure we're getting actual pages (level 1), not actions
            AND SPLIT_PART(path, '.', 2) != ''
            GROUP BY SPLIT_PART(path, '.', 2)
            ORDER BY SPLIT_PART(path, '.', 2)
        LOOP
            -- Check if page has tabs (4-level path) or just actions (3-level path)
            IF EXISTS (
                SELECT 1 FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
                AND is_active = true
                AND ARRAY_LENGTH(string_to_array(path, '.'), 1) = 4  -- module.page.tab.action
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
                    AND ARRAY_LENGTH(string_to_array(path, '.'), 1) = 4
                    GROUP BY SPLIT_PART(path, '.', 3)
                    ORDER BY SPLIT_PART(path, '.', 3)
                LOOP
                    -- Get actions for this tab
                    SELECT jsonb_agg(SPLIT_PART(path, '.', 4) ORDER BY path)
                    INTO actions_arr
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.' || tab_record.tab_key || '.%'
                    AND is_active = true
                    AND ARRAY_LENGTH(string_to_array(path, '.'), 1) = 4;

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
                -- Page has direct actions (no tabs) - 3-level path: module.page.action
                SELECT jsonb_agg(SPLIT_PART(path, '.', 3) ORDER BY path)
                INTO actions_arr
                FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                AND ARRAY_LENGTH(string_to_array(path, '.'), 1) = 3  -- module.page.action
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

        -- Only add module if it has pages
        IF jsonb_array_length((module_obj->'pages')::jsonb) > 0
           OR jsonb_typeof(module_obj->'pages') = 'object'
           AND (module_obj->'pages')::text != '{}'::text THEN
            result := jsonb_set(
                result,
                ARRAY[module_record.path],
                module_obj
            );
        END IF;
    END LOOP;

    RETURN result;
END;
$$;

-- Ensure function is accessible
GRANT EXECUTE ON FUNCTION get_permission_structure() TO authenticated;

COMMENT ON FUNCTION get_permission_structure() IS
'Returns the granular permission structure for modules that have pages/tabs.
Only returns modules with 3+ level permissions (module.page.action or deeper).
Basic modules with only 2-level permissions (module.action) are excluded.';
