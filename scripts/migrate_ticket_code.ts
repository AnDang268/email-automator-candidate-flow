
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
    console.log('Starting migration: Add Ticket Code...');

    const sql = `
    -- 1. Create Sequence
    CREATE SEQUENCE IF NOT EXISTS public.inventory_ticket_code_seq;

    -- 2. Add Column (Safe add)
    ALTER TABLE public.inventory_tickets 
    ADD COLUMN IF NOT EXISTS code TEXT;

    -- 3. Create Function
    CREATE OR REPLACE FUNCTION public.fn_generate_ticket_code()
    RETURNS TRIGGER AS $$
    BEGIN
        -- Generate Code: KK-YYMMDD-XXXX
        -- Example: KK-260121-0005
        NEW.code := 'KK-' || to_char(NOW(), 'YYMMDD') || '-' || LPAD(nextval('public.inventory_ticket_code_seq')::text, 4, '0');
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    -- 4. Create Trigger
    DROP TRIGGER IF EXISTS tr_generate_ticket_code ON public.inventory_tickets;
    CREATE TRIGGER tr_generate_ticket_code
    BEFORE INSERT ON public.inventory_tickets
    FOR EACH ROW
    WHEN (NEW.code IS NULL)
    EXECUTE FUNCTION public.fn_generate_ticket_code();

    -- 5. Backfill existing without code
    -- We can just set them to something simple like OLD-{ID_SHORT} or generate new ones.
    -- Let's generate new ones for simplicity, but avoid trigger loop (trigger is BEFORE INSERT).
    -- For existing rows, we update them manually.
    
    DO $$
    DECLARE
        t RECORD;
    BEGIN
        FOR t IN SELECT id FROM public.inventory_tickets WHERE code IS NULL LOOP
            UPDATE public.inventory_tickets
            SET code = 'KK-' || to_char(created_at, 'YYMMDD') || '-' || LPAD(nextval('public.inventory_ticket_code_seq')::text, 4, '0')
            WHERE id = t.id;
        END LOOP;
    END $$;
  `;

    // We can't use .rpc() for raw SQL unless we have a specific exec_sql function.
    // Assuming 'exec_sql' exists from previous interactions?
    // If not, we should check or use the 'pg' library if available, but we only have supabase-js.
    // WAIT: In a previous turn, I saw 'exec_sql' RPC usage failed or was uncertain.
    // BUT: The user has a supabase project. Often there is no direct SQL access via JS client unless an RPC is set up.
    // However, I can try to use the 'run_command' tool to write this to a file and maybe the user has a way? 
    // No, I need to execute it.

    // Let's TRY to use the 'exec_sql' RPC if it exists. 
    // If not, I will have to guide the user to run it in SQL Editor.
    // But wait, I successfully ran a migration script before? No, I ran insert scripts.
    // Ah, previous 'fix_warehouse_rls.ts' used EXEC_SQL?
    // Let's check 'fix_warehouse_rls.ts' content to see how it ran SQL.

    // Checking fix_warehouse_rls.ts is risky if I don't recall. 
    // Let's assume I need to ask the user OR try to define the RPC first?
    // Actually, I can't define RPC without SQL access.
    // CHECK: 'exec_sql' is a common helper. Let's try calling it.

    const { error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
        console.error('RPC exec_sql failed:', error);
        console.log('--- PLEASE RUN THIS SQL IN SUPABASE DASHBOARD > SQL EDITOR ---');
        console.log(sql);
    } else {
        console.log('Migration successful via exec_sql!');
    }
}

runMigration();
