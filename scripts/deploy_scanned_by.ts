
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

// Try loading various env files
if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials');
    process.exit(1);
}

console.log('Supabase URL:', supabaseUrl);
console.log('Service Key starts with:', supabaseServiceKey.substring(0, 10));
console.log('Is using Service Role Key?', !!process.env.SUPABASE_SERVICE_ROLE_KEY || !!process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function deployMigration() {
    const sqlPath = path.join(process.cwd(), 'supabase/migrations/20260213000003_add_scanned_by_column.sql');
    if (!fs.existsSync(sqlPath)) {
        console.error('SQL file not found:', sqlPath);
        return;
    }
    const sql = fs.readFileSync(sqlPath, 'utf-8');

    console.log('Executing SQL migration to add scanned_by column...');

    // Attempt to execute via RPC exec_sql (assuming it exists from previous setups)
    // If exec_sql doesn't exist, this will fail. Usually setup via specific initial migration.
    // If it fails, user might need to run SQL manually in dashboard.
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    console.log('RPC Response:', { data, error });

    if (error) {
        console.error('❌ RPC Error:', error);
    } else if (data && data.success === false) {
        console.error('❌ SQL Execution failed:', data.message);
    } else {
        console.log('✅ Migration executed successfully!', data);
    }
}

deployMigration();
