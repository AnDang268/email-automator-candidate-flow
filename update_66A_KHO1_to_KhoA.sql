-- Update specific legacy codes to 'Kho A'
-- Based on user request and screenshot

-- 1. Update '66A' -> 'Kho A'
UPDATE public.printing_products
SET warehouse = 'Kho A'
WHERE warehouse = '66A';

-- 2. Update 'KHO 1' -> 'Kho A'
UPDATE public.printing_products
SET warehouse = 'Kho A'
WHERE warehouse = 'KHO 1';

-- Verify results
SELECT warehouse, count(*) 
FROM public.printing_products 
WHERE warehouse IN ('Kho A', '66A', 'KHO 1')
GROUP BY warehouse;
