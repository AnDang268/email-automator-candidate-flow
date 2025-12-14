-- Enhanced RPC: Support both 3-level AND 4-level structures

DROP FUNCTION IF EXISTS get_permission_structure();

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
    module_obj JSONB;
    page_obj JSONB;
    actions_arr JSONB;
    has_tabs BOOLEAN;
BEGIN
    -- Get all modules with 3+ level granular structure
    FOR module_record IN
        SELECT
            p1.code,
            p1.name,
            p1.path,
            p1.metadata
        FROM permissions p1
        WHERE p1.level = 0
        AND p1.is_active = true
        AND EXISTS (
            SELECT 1 FROM permissions p2
            WHERE p2.path LIKE p1.path || '.%.%'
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

        -- Get all unique pages by parsing paths (không cần level=1 record)
        -- Extract page from both 3-level and 4-level structures
        FOR page_record IN
            SELECT DISTINCT
                page_key,
                MIN(name) as name
            FROM (
                -- Get pages from 3-level: module.page.action
                SELECT
                    SPLIT_PART(path, '.', 2) as page_key,
                    name
                FROM permissions
                WHERE path LIKE module_record.path || '.%'
                AND is_active = true
                AND array_length(string_to_array(path, '.'), 1) = 3
                AND SPLIT_PART(path, '.', 2) != ''
                
                UNION
                
                -- Get pages from 4-level: module.page.tab.action  
                SELECT
                    SPLIT_PART(path, '.', 2) as page_key,
                    name
                FROM permissions
                WHERE path LIKE module_record.path || '.%'
                AND is_active = true
                AND array_length(string_to_array(path, '.'), 1) = 4
                AND SPLIT_PART(path, '.', 2) != ''
            ) all_pages
            WHERE page_key NOT IN ('add', 'edit', 'view', 'delete', 'create')  -- Loại basic actions
            GROUP BY page_key
            ORDER BY page_key
        LOOP
            -- Check if this page has 4-level structure (tabs)
            SELECT COUNT(*) > 0 INTO has_tabs
            FROM permissions
            WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
            AND is_active = true
            AND array_length(string_to_array(path, '.'), 1) = 4;

            IF has_tabs THEN
                -- 4-level structure: page has tabs
                page_obj := jsonb_build_object('tabs', '{}'::jsonb);

                FOR tab_record IN
                    SELECT
                        SPLIT_PART(path, '.', 3) as tab_key,
                        MIN(name) as name
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                    AND is_active = true
                    AND SPLIT_PART(path, '.', 3) != ''
                    AND array_length(string_to_array(path, '.'), 1) = 4
                    GROUP BY SPLIT_PART(path, '.', 3)
                    ORDER BY SPLIT_PART(path, '.', 3)
                LOOP
                    -- Get actions for this tab
                    SELECT COALESCE(jsonb_agg(SPLIT_PART(path, '.', 4) ORDER BY path), '[]'::jsonb)
                    INTO actions_arr
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.' || tab_record.tab_key || '.%'
                    AND is_active = true
                    AND array_length(string_to_array(path, '.'), 1) = 4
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
                -- 3-level structure: page has direct actions
                SELECT COALESCE(jsonb_agg(SPLIT_PART(path, '.', 3) ORDER BY path), '[]'::jsonb)
                INTO actions_arr
                FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                AND is_active = true
                AND array_length(string_to_array(path, '.'), 1) = 3
                AND SPLIT_PART(path, '.', 3) != '';

                IF actions_arr IS NOT NULL AND jsonb_array_length(actions_arr) > 0 THEN
                    page_obj := jsonb_build_object(
                        'label', COALESCE(page_record.name, page_record.page_key),
                        'actions', actions_arr
                    );
                END IF;
            END IF;

            -- Add page if it has content
            IF page_obj IS NOT NULL AND page_obj != '{}'::jsonb THEN
                module_obj := jsonb_set(
                    module_obj,
                    ARRAY['pages', page_record.page_key],
                    page_obj
                );
            END IF;
        END LOOP;

        -- Add module to result if it has pages
        IF module_obj->'pages' IS NOT NULL
           AND jsonb_typeof(module_obj->'pages') = 'object'
           AND module_obj->'pages' != '{}'::jsonb THEN
            
            result := result || jsonb_build_object(module_record.path, module_obj);
        END IF;
    END LOOP;

    RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_permission_structure() TO authenticated;
GRANT EXECUTE ON FUNCTION get_permission_structure() TO anon;

COMMENT ON FUNCTION get_permission_structure() IS
'Returns permission structure supporting both 3-level (module.page.action) and 4-level (module.page.tab.action) hierarchies.';

-- Test it
SELECT get_permission_structure();
