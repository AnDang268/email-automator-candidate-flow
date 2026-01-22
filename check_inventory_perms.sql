-- Check if 'inventory_report' or similar exists
SELECT * FROM permissions WHERE name ILIKE '%Kho%' OR code ILIKE '%inventory%';

-- Check structure level
SELECT module, code, level FROM permissions WHERE code LIKE 'inventory%' OR module = 'reports';
