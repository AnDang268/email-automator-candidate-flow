-- More robust version of get_permission_structure
-- Fixes potential NULL handling and array_length issues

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
    path_parts TEXT[];
    path_depth INT;
BEGIN
    -- Only get modules that have ACTUAL granular structure (3+ levels)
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
            WHERE p2.path LIKE p1.path || '.%.%'  -- At least 3 levels
            AND p2.is_active = true
            AND array_length(string_to_array(p2.path, '.'), 1) >= 3
        )
        ORDER BY
            COALESCE((p1.metadata->>'ui_order')::int, 9999),
            p1.code
    LOOP
        module_obj := jsonb_build_object(
            'code', module_record.code,
            'label', COALESCE(module_record.metadata->>'ui_label', module_record.name),
            'pages', '{}'::jsonb
        );

        -- Get pages for this module (level 1)
        FOR page_record IN
            SELECT DISTINCT
                SPLIT_PART(path, '.', 2) as page_key,
                MIN(name) as name,
                (array_agg(metadata ORDER BY path NULLS LAST))[1] as metadata
            FROM permissions
            WHERE path LIKE module_record.path || '.%'
            AND level >= 1
            AND is_active = true
            AND SPLIT_PART(path, '.', 2) != ''
            AND array_length(string_to_array(path, '.'), 1) >= 3  -- At least 3 levels total
            GROUP BY SPLIT_PART(path, '.', 2)
            ORDER BY SPLIT_PART(path, '.', 2)
        LOOP
            -- Check if this page has tabs (4-level) or direct actions (3-level)
            -- Count permissions to determine structure
            SELECT COUNT(*) INTO path_depth
            FROM permissions
            WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
            AND is_active = true
            AND array_length(string_to_array(path, '.'), 1) = 4;

            IF path_depth > 0 THEN
                -- Page has tabs (4-level structure)
                page_obj := jsonb_build_object('tabs', '{}'::jsonb);

                FOR tab_record IN
                    SELECT DISTINCT
                        SPLIT_PART(path, '.', 3) as tab_key,
                        MIN(name) as name
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                    AND is_active = true
                    AND SPLIT_PART(path, '.', 3) != ''
                    AND COALESCE(array_length(string_to_array(path, '.'), 1), 0) = 4
                    GROUP BY SPLIT_PART(path, '.', 3)
                    ORDER BY SPLIT_PART(path, '.', 3)
                LOOP
                    -- Get actions for this tab
                    SELECT COALESCE(jsonb_agg(SPLIT_PART(path, '.', 4) ORDER BY path), '[]'::jsonb)
                    INTO actions_arr
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.' || tab_record.tab_key || '.%'
                    AND is_active = true
                    AND COALESCE(array_length(string_to_array(path, '.'), 1), 0) = 4
                    AND SPLIT_PART(path, '.', 4) != '';

                    IF actions_arr IS NOT NULL AND jsonb_array_length(actions_arr) > 0 THEN
                        page_obj := jsonb_set(
                            page_obj,
                            ARRAY['tabs', tab_record.tab_key],
                            jsonb_build_object(
                                'label', COALESCE(tab_record.name, tab_record.tab_key),
                                'actions', actions_arr
                            )
                        );
                    END IF;
                END LOOP;
            ELSE
                -- Page has direct actions (3-level structure)
                SELECT COALESCE(jsonb_agg(SPLIT_PART(path, '.', 3) ORDER BY path), '[]'::jsonb)
                INTO actions_arr
                FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                AND is_active = true
                AND COALESCE(array_length(string_to_array(path, '.'), 1), 0) = 3
                AND SPLIT_PART(path, '.', 3) != '';

                IF actions_arr IS NOT NULL AND jsonb_array_length(actions_arr) > 0 THEN
                    page_obj := jsonb_build_object(
                        'label', COALESCE(page_record.name, page_record.page_key),
                        'actions', actions_arr
                    );
                END IF;
            END IF;

            -- Only add page if it has content
            IF page_obj IS NOT NULL AND page_obj != '{}'::jsonb THEN
                module_obj := jsonb_set(
                    module_obj,
                    ARRAY['pages', page_record.page_key],
                    page_obj
                );
            END IF;
        END LOOP;

        -- Only add module if it has pages with content
        IF module_obj->'pages' IS NOT NULL
           AND jsonb_typeof(module_obj->'pages') = 'object'
           AND module_obj->'pages' != '{}'::jsonb THEN
            result := jsonb_set(
                result,
                ARRAY[module_record.path],
                module_obj
            );
        END IF;
    END LOOP;

    RETURN result;
EXCEPTION WHEN OTHERS THEN
    -- Log the error and return empty object instead of failing
    RAISE WARNING 'Error in get_permission_structure: % %', SQLERRM, SQLSTATE;
    RETURN '{}'::jsonb;
END;
$$;

-- Ensure function is accessible
GRANT EXECUTE ON FUNCTION get_permission_structure() TO authenticated;

COMMENT ON FUNCTION get_permission_structure() IS
'Returns the granular permission structure for modules that have pages/tabs.
Only returns modules with 3+ level permissions (module.page.action or deeper).
Basic modules with only 2-level permissions (module.action) are excluded.
Version 2: More robust NULL handling and error recovery.';
