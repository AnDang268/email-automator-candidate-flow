-- ===========================================================================
-- 🕵️ CHECK MOBILE SCANNER PERMISSIONS
-- ===========================================================================

SELECT * FROM permissions WHERE module = 'mobile_scanner' ORDER BY level, code;
