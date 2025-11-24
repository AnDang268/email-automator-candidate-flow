-- ===========================================================================
-- FIX: Replace MIN(metadata) with array_agg for JSONB compatibility
-- ===========================================================================
-- ERROR: function min(jsonb) does not exist
-- SOLUTION: Use (array_agg(metadata))[1] instead of MIN(metadata)
-- ===========================================================================

CREATE OR REPLACE FUNCTION get_permission_structure()
RETURNS JSONB
LANGUAGE plpgsql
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
    actions_array JSONB := '[]'::jsonb;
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
                (array_agg(metadata))[1] as metadata  -- FIX: Use array_agg instead of MIN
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
                    actions_array := '[]'::jsonb;
                    FOR action_record IN
                        SELECT SPLIT_PART(path, '.', 4) as action_key
                        FROM permissions
                        WHERE path LIKE module_record.path || '.' || page_record.page_key || '.' || tab_record.tab_key || '.%'
                        AND is_active = true
                        AND SPLIT_PART(path, '.', 4) != ''
                        ORDER BY SPLIT_PART(path, '.', 4)
                    LOOP
                        actions_array := actions_array || to_jsonb(action_record.action_key);
                    END LOOP;

                    tab_obj := jsonb_build_object(
                        'label', tab_record.name,
                        'actions', actions_array
                    );
                    page_obj := jsonb_set(
                        page_obj,
                        ARRAY['tabs', tab_record.tab_key],
                        tab_obj
                    );
                END LOOP;

                module_obj := jsonb_set(
                    module_obj,
                    ARRAY['pages', page_record.page_key],
                    page_obj
                );
            ELSE
                -- Page has only actions (no tabs)
                actions_array := '[]'::jsonb;
                FOR action_record IN
                    SELECT SPLIT_PART(path, '.', 3) as action_key
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                    AND is_active = true
                    AND SPLIT_PART(path, '.', 3) != ''
                    AND level >= 2
                    ORDER BY SPLIT_PART(path, '.', 3)
                LOOP
                    actions_array := actions_array || to_jsonb(action_record.action_key);
                END LOOP;

                page_obj := jsonb_build_object(
                    'label', COALESCE(page_record.metadata->>'ui_label', page_record.name),
                    'actions', actions_array
                );

                module_obj := jsonb_set(
                    module_obj,
                    ARRAY['pages', page_record.page_key],
                    page_obj
                );
            END IF;
        END LOOP;

        result := jsonb_set(
            result,
            ARRAY[module_record.code],
            module_obj
        );
    END LOOP;

    RETURN result;
END;
$$;

-- Test the function
DO $$
DECLARE
    test_result JSONB;
BEGIN
    RAISE NOTICE '✅ Fixed MIN(jsonb) error - testing function...';

    -- Test function
    SELECT get_permission_structure() INTO test_result;

    IF test_result IS NOT NULL THEN
        RAISE NOTICE '✅ Function works! Structure has % modules',
            (SELECT COUNT(*) FROM jsonb_object_keys(test_result));
        RAISE NOTICE '';
        RAISE NOTICE 'Sample output (first 500 chars):';
        RAISE NOTICE '%', LEFT(test_result::text, 500);
    ELSE
        RAISE NOTICE '⚠️ Function returned NULL';
    END IF;
END $$;
