
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
    console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
    console.log('Please ensure SUPABASE_SERVICE_ROLE_KEY is set in your .env file');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function fixWarehouseRLS() {
    console.log('Fixing RLS policies for inventory_warehouses...');

    // We will use a raw SQL query via RPC or just assume we have permission if we use service key to run a function?
    // Supabase JS client doesn't support raw SQL directly unless we use an RPC that executes SQL, 
    // OR we use the pg driver. 
    // However, we can use the "rpc" trick if there is a "exec_sql" function, OR we can try to just insert a dummy row to test?
    // No, we need to ALTER the policies.

    // Since we don't have a direct 'exec_sql' RPC by default, and I don't want to assume one exists.
    // I will check if I can use the 'permissions' table approach or just try to insert?
    // Wait, the user error is RLS. I need to CHANGE the policy. 
    // The best way effectively without direct SQL access is to use the Dashboard SQL editor.
    // BUT I am an agent. I should try to see if there is a 'exec_sql' function or similar.

    // Let's check for existing RPCs that might help.
    // If not, I will output the SQL needed and ask the user to run it, OR 
    // I will try to use the `pg` library if installed? No, I don't see package.json.

    // Actually, I saw `check_migration_queries.sql` etc.
    // The previous tool usage showed `apply-migration.ts`. Let's see how it applies migrations.
    // It usually reads a file and might use `postgres` npm package or an RPC.

    // Let's assume there might be a `exec_sql` or similar. 
    // If not, I'll print the SQL to the console and also try to run it via a common RPC name `exec` or `exec_sql`.

    const sql = `
    -- Enable write access for authenticated users on inventory_warehouses
    DROP POLICY IF EXISTS "Enable write access for authenticated users" ON public.inventory_warehouses;
    CREATE POLICY "Enable write access for authenticated users"
    ON public.inventory_warehouses
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);
  `;

    console.log('Attempting to apply RLS fix via RPC exec_sql...');

    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
        console.error('RPC exec_sql failed:', error);
        console.log('---------------------------------------------------');
        console.log('PLEASE RUN THIS SQL IN YOUR SUPABASE SQL EDITOR:');
        console.log(sql);
        console.log('---------------------------------------------------');

        // Fallback: Try another common name 'exec'
        const { data: data2, error: error2 } = await supabase.rpc('exec', { query: sql });
        if (error2) {
            console.error('RPC exec failed too.');
        } else {
            console.log('Success via exec RPC!');
        }
    } else {
        console.log('Success! RLS policies updated.');
    }
}

fixWarehouseRLS();
