
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkColumns() {
    console.log('Checking columns for user_resources...');

    // Method 1: RPC if available (unlikely)
    // Method 2: Select one row implies we can't see columns easily without data
    // Method 3: PostgREST usually exposes openapi spec at root, but difficult to parse here.
    // Method 4: Run a raw SQL query via our established `exec_sql` RPC if it exists (it was used in run-sql-migrations)

    try {
        const { data, error } = await supabase.rpc('exec_sql', {
            sql_query: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'user_resources';"
        });

        if (error) {
            console.error('Error running exec_sql:', error);
            console.log('Attempting alternative: Insert dummy to see error fields? No, checking migration file history.');
        } else {
            console.log('Columns:', data);
        }
    } catch (e) {
        console.error(e);
    }
}

checkColumns();
