-- Simplified RPC for debugging - removes EXCEPTION block to see actual error

DROP FUNCTION IF EXISTS get_permission_structure_debug();

CREATE OR REPLACE FUNCTION get_permission_structure_debug()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result JSONB := '{}'::jsonb;
    module_record RECORD;
    page_record RECORD;
    module_obj JSONB;
    page_obj JSONB;
    actions_arr JSONB;
BEGIN
    -- Get first module only for testing
    FOR module_record IN
        SELECT DISTINCT
            p1.code,
            p1.name,
            p1.path,
            p1.metadata
        FROM permissions p1
        WHERE p1.level = 0
        AND p1.is_active = true
        AND p1.code = 'company_wiki'  -- Test with company_wiki only
        LIMIT 1
    LOOP
        RAISE NOTICE 'Processing: %', module_record.code;
        
        module_obj := jsonb_build_object(
            'code', module_record.code,
            'label', COALESCE(module_record.metadata->>'ui_label', module_record.name),
            'pages', '{}'::jsonb
        );
        
        RAISE NOTICE 'Module obj created: %', module_obj;

        -- Get pages (3-level structure only for simplicity)
        FOR page_record IN
            SELECT DISTINCT
                SPLIT_PART(path, '.', 2) as page_key,
                MIN(name) as name
            FROM permissions
            WHERE path LIKE module_record.path || '.%'
            AND level >= 1
            AND is_active = true
            AND SPLIT_PART(path, '.', 2) != ''
            AND array_length(string_to_array(path, '.'), 1) = 3  -- Only 3-level
            GROUP BY SPLIT_PART(path, '.', 2)
            LIMIT 2  -- Test with first 2 pages only
        LOOP
            RAISE NOTICE '  Page: %', page_record.page_key;
            
            -- Get actions
            SELECT COALESCE(jsonb_agg(SPLIT_PART(path, '.', 3) ORDER BY path), '[]'::jsonb)
            INTO actions_arr
            FROM permissions
            WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
            AND is_active = true
            AND array_length(string_to_array(path, '.'), 1) = 3
            AND SPLIT_PART(path, '.', 3) != '';

            RAISE NOTICE '  Actions: %', actions_arr;

            IF actions_arr IS NOT NULL AND jsonb_array_length(actions_arr) > 0 THEN
                page_obj := jsonb_build_object(
                    'label', COALESCE(page_record.name, page_record.page_key),
                    'actions', actions_arr
                );
                
                RAISE NOTICE '  Page obj: %', page_obj;
                
                -- Add to module
                module_obj := jsonb_set(
                    module_obj,
                    ARRAY['pages', page_record.page_key],
                    page_obj
                );
                
                RAISE NOTICE '  Module after adding page: %', module_obj;
            END IF;
        END LOOP;

        -- Check if module has pages
        RAISE NOTICE 'Final module obj: %', module_obj;
        RAISE NOTICE 'Pages: %', module_obj->'pages';
        RAISE NOTICE 'Pages is empty: %', (module_obj->'pages' = '{}'::jsonb);
        
        IF module_obj->'pages' IS NOT NULL
           AND jsonb_typeof(module_obj->'pages') = 'object'
           AND module_obj->'pages' != '{}'::jsonb THEN
            
            RAISE NOTICE 'Adding module to result with path: %', module_record.path;
            
            -- Try building result
            result := result || jsonb_build_object(module_record.path, module_obj);
            
            RAISE NOTICE 'Result after merge: %', result;
        ELSE
            RAISE NOTICE 'Module not added - pages empty';
        END IF;
    END LOOP;

    RAISE NOTICE 'Final result: %', result;
    RETURN result;
END;
$$;

-- Test it
SELECT get_permission_structure_debug();
