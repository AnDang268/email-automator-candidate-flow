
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

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials in .env.local');
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function executeSql(sql: string): Promise<void> {
    console.log(`\n🔄 Executing SQL...`);
    try {
        const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

        if (error) {
            console.error("RPC Error:", error);
            // Fallback: The exec_sql might not exist or be accessible. 
            // If this fails, we might just have to Notify User.
            throw error;
        }
        console.log(`✅ SQL executed successfully`);
    } catch (err) {
        console.error(`❌ Failed to execute SQL:`, err);
        throw err;
    }
}

const MIGRATION_FILES = [
    'supabase/migrations/20260109000000_create_print_label_queue.sql',
    'supabase/migrations/20260109010000_create_printing_products.sql',
    'supabase/migrations/20260109030000_add_group_to_printing_products.sql',
    'supabase/migrations/20260109040000_add_status_to_printing_products.sql',
    'supabase/migrations/20260109050000_add_print_qty_to_printing_products.sql',
    'supabase/migrations/20260109060000_enable_public_printing_access.sql',
    'supabase/migrations/20260109070000_add_print_portal_password.sql',
    'supabase/migrations/20260109080000_add_stock_qty_to_printing_products.sql',
    'supabase/migrations/20260109090000_create_printing_templates.sql',
    'supabase/migrations/20260109100000_seed_system_templates.sql',
    'supabase/migrations/20260109110000_enable_public_template_access.sql',
    'supabase/migrations/20260109120000_update_template_name.sql'
];

async function runMigration() {
    for (const migrationFile of MIGRATION_FILES) {
        const migrationPath = path.join(process.cwd(), migrationFile);
        console.log(`Reading migration file: ${migrationPath}`);
        const sql = fs.readFileSync(migrationPath, 'utf-8');
        await executeSql(sql);
    }
}

runMigration().catch(console.error);
