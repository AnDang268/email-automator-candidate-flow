-- =====================================================
-- MIGRATION: Hide Vote Show from Sidebar
-- Date: 2025-12-17 09:00:00
-- Description:
--   Remove menu_url from Vote Show module to hide it from sidebar
--   Module still exists in database but won't appear in menu
-- =====================================================

BEGIN;

DO $$
BEGIN
    RAISE NOTICE '=== Hiding Vote Show from Sidebar ===';

    -- Remove menu_url, menu_icon, menu_group, menu_items from metadata
    UPDATE permissions
    SET metadata = metadata - 'menu_url' - 'menu_icon' - 'menu_group' - 'menu_items'
    WHERE code = 'vote_show' AND level = 0;

    RAISE NOTICE '✅ Vote Show hidden from sidebar (menu_url removed)';
    RAISE NOTICE '📝 Note: Module still exists, just not visible in menu';
END $$;

-- Verify
DO $$
DECLARE
    v_menu_url TEXT;
BEGIN
    SELECT metadata->>'menu_url' INTO v_menu_url
    FROM permissions
    WHERE code = 'vote_show' AND level = 0;

    IF v_menu_url IS NULL THEN
        RAISE NOTICE '✅ SUCCESS: Vote Show menu_url is NULL (hidden from sidebar)';
    ELSE
        RAISE NOTICE '❌ ERROR: Vote Show still has menu_url: %', v_menu_url;
    END IF;
END $$;

COMMIT;
