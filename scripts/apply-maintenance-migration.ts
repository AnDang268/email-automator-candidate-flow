
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Load env vars
dotenv.config();

// Try to find .env file in parent directories if not found
if (!process.env.VITE_SUPABASE_URL) {
    dotenv.config({ path: path.join(process.cwd(), '.env') });
}

const supabaseUrl = process.env.VITE_SUPABASE_URL;
// Prefer Service Role Key for migrations, fall back to Anon Key (which might fail for DDL)
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase credentials in .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runSQLMigration(filePath: string) {
    console.log(`\n📄 Running migration: ${path.basename(filePath)}`);

    if (!fs.existsSync(filePath)) {
        console.error(`   ❌ File not found: ${filePath}`);
        return false;
    }

    try {
        const sql = fs.readFileSync(filePath, 'utf-8');

        // Try exec_sql RPC
        const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

        if (error) {
            console.error(`   ❌ RPC Error:`, error.message);
            // Fallback message
            if (error.code === '42883') { // undefined_function
                console.error('      (The database helper function "exec_sql" does not exist. You must run migrations manually via Dashboard)');
            }
            if (error.code === '42501') { // insufficient_privilege
                console.error('      (Permission denied. You might need the SERVICE_ROLE_KEY or run manually)');
            }
            return false;
        }

        console.log(`   ✅ Success`);
        return true;
    } catch (error: any) {
        console.error(`   ❌ Exception:`, error.message);
        return false;
    }
}

async function main() {
    console.log('🚀 Applying Maintenance Fixes...');
    console.log('Target URL:', supabaseUrl);

    const migrations = [
        'supabase/migrations/20260106000007_create_asset_maintenance_logs.sql',
        'supabase/migrations/20260108000000_update_maintenance_types.sql'
    ];

    let successCount = 0;

    for (const file of migrations) {
        const fullPath = path.join(process.cwd(), file);
        const success = await runSQLMigration(fullPath);
        if (success) successCount++;
    }

    if (successCount === migrations.length) {
        console.log('\n✅ All updates applied successfully!');
    } else {
        console.log('\n⚠️  Some updates failed. Please run the SQL manually.');
        process.exit(1);
    }
}

main();
