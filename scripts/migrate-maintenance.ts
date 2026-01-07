
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Fix for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials in .env or .env.local');
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
    console.log('🚀 Maintenance Logs Migration Started');

    const migrationFile = 'supabase/migrations/20260106000007_create_asset_maintenance_logs.sql';
    const fullPath = path.join(process.cwd(), migrationFile);

    if (!fs.existsSync(fullPath)) {
        console.error(`❌ Migration file not found: ${migrationFile}`);
        process.exit(1);
    }

    const sql = fs.readFileSync(fullPath, 'utf-8');

    console.log(`\n🔄 Executing: ${migrationFile}...`);

    try {
        // Try to execute via RPC 'exec_sql' if available
        const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

        if (error) {
            // If exec_sql is not available, this approach fails. 
            // We can fall back to direct query if using pg, but here we use supabase-js.
            // Usually 'exec_sql' is a custom function added to the DB for this purpose.
            console.error(`❌ Error executing migration:`, error);

            if (error.message.includes('function "exec_sql" does not exist')) {
                console.error("The database function 'exec_sql' is missing. Please create it or use direct SQL connection.");
            }
            process.exit(1);
        }

        console.log(`✅ Migration completed successfully`);
        if (data) console.log('Result:', data);

    } catch (err) {
        console.error(`❌ Failed to execute migration:`, err);
        process.exit(1);
    }
}

runMigration();
