DO $$
BEGIN
    -- Fix inconsistent "Tiện ích" group names (e.g. trailing spaces, slightly different encoding)
    -- This merges all variations into one single group
    UPDATE permissions
    SET metadata = jsonb_set(metadata, '{menu_group}', '"Tiện ích"')
    WHERE metadata->>'menu_group' ILIKE 'Tiện ích%';

    RAISE NOTICE '✅ Normalized "Tiện ích" menu group names to prevent duplicates';
END $$;
