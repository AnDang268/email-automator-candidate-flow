
-- 1. Add checker_id to inventory_tickets if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inventory_tickets' AND column_name = 'checker_id') THEN
        ALTER TABLE "inventory_tickets" ADD COLUMN "checker_id" uuid;
    END IF;
END $$;

-- 2. Add scanned_by column to inventory_ticket_items if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'inventory_ticket_items' 
        AND column_name = 'scanned_by'
    ) THEN
        ALTER TABLE "inventory_ticket_items" 
        ADD COLUMN "scanned_by" uuid;
    END IF;
END $$;

-- 3. Drop ANY existing foreign key constraints on these columns to start fresh
-- This handles cases where old constraints might point to 'users' or 'profiles'
DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop constraints for inventory_ticket_items.scanned_by
    FOR r IN (
        SELECT constraint_name 
        FROM information_schema.key_column_usage 
        WHERE table_name = 'inventory_ticket_items' 
        AND column_name = 'scanned_by'
        AND table_schema = 'public'
    ) LOOP
        EXECUTE 'ALTER TABLE "inventory_ticket_items" DROP CONSTRAINT IF EXISTS ' || quote_ident(r.constraint_name);
    END LOOP;

    -- Drop constraints for inventory_tickets.checker_id
    FOR r IN (
        SELECT constraint_name 
        FROM information_schema.key_column_usage 
        WHERE table_name = 'inventory_tickets' 
        AND column_name = 'checker_id'
        AND table_schema = 'public'
    ) LOOP
        EXECUTE 'ALTER TABLE "inventory_tickets" DROP CONSTRAINT IF EXISTS ' || quote_ident(r.constraint_name);
    END LOOP;
END $$;

-- 4. Data Migration: Try to map existing profiles IDs to employee IDs
UPDATE inventory_ticket_items iti
SET scanned_by = p.employee_id
FROM profiles p
WHERE iti.scanned_by = p.id
AND p.employee_id IS NOT NULL;

UPDATE inventory_tickets it
SET checker_id = p.employee_id
FROM profiles p
WHERE it.checker_id = p.id
AND p.employee_id IS NOT NULL;

-- 5. CRITICAL: Cleanup data that would violate the new FK to 'employees'
-- Set to NULL if the ID doesn't exist in the employees table
UPDATE "inventory_ticket_items"
SET "scanned_by" = NULL
WHERE "scanned_by" IS NOT NULL
AND "scanned_by" NOT IN (SELECT "id" FROM "employees");

UPDATE "inventory_tickets"
SET "checker_id" = NULL
WHERE "checker_id" IS NOT NULL
AND "checker_id" NOT IN (SELECT "id" FROM "employees");

-- 6. Now add the correct Foreign Key constraints pointing to employees(id)
ALTER TABLE "inventory_ticket_items" 
ADD CONSTRAINT "inventory_ticket_items_scanned_by_fkey" 
FOREIGN KEY ("scanned_by") REFERENCES "employees"("id") ON DELETE SET NULL;

ALTER TABLE "inventory_tickets" 
ADD CONSTRAINT "inventory_tickets_checker_id_fkey" 
FOREIGN KEY ("checker_id") REFERENCES "employees"("id") ON DELETE SET NULL;

-- 7. Fix Permission Codes: Sync with frontend (replace 'create' with 'add')
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM permissions WHERE code = 'mobile_scanner.create') THEN
        DELETE FROM permissions WHERE code = 'mobile_scanner.add';
        UPDATE permissions 
        SET code = 'mobile_scanner.add', 
            path = 'mobile_scanner.add',
            name = 'Tạo phiếu kiểm kê (Thêm)'
        WHERE code = 'mobile_scanner.create';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'mobile_scanner.add') THEN
        INSERT INTO permissions (code, name, module, level, path)
        VALUES ('mobile_scanner.add', 'Tạo phiếu kiểm kê (Thêm)', 'mobile_scanner', 10, 'mobile_scanner.add');
    END IF;
END $$;

-- 8. Force schema cache reload
NOTIFY pgrst, 'reload schema';
