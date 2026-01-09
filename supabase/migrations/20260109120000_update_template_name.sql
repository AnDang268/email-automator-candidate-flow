-- Rename "1 Tem 50x50mm (Standard)" to "2 Tem 50x50mm (Standard)"
UPDATE "public"."printing_templates"
SET "name" = '2 Tem 50x50mm (Standard)'
WHERE "name" = '1 Tem 50x50mm (Standard)' AND "is_system" = true;
