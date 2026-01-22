
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

// Try loading various env files
if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials');
    process.exit(1);
}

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
    const { error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
        console.error('❌ Migration failed:', error);
        // Fallback: Try to use pg_query if available or just log instruction
        console.log('If exec_sql is not available, please run the SQL manually in Supabase SQL Editor.');
    } else {
        console.log('✅ scanned_by column added successfully!');
    }
}

deployMigration();
