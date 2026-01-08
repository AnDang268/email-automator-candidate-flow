
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
const envLocalPath = path.resolve(process.cwd(), '.env.local');
const envPath = path.resolve(process.cwd(), '.env');

dotenv.config({ path: envLocalPath });
if (!process.env.VITE_SUPABASE_URL) {
    dotenv.config({ path: envPath });
}

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
// Note: This usually requires Service Role Key to execute arbitrary SQL or admin functions, 
// but we'll try with Anon or see if we can use a wrapper. 
// If this fails, we'll ask the user to run it in SQL Editor.

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase URL or Key');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function reloadSchema() {
    console.log('🔄 Attempting to reload PostgREST schema cache...');

    // Method 1: Call exec_sql if available (we used it in migrations)
    const { data, error } = await supabase.rpc('exec_sql', {
        sql: "NOTIFY pgrst, 'reload config';"
    });

    if (error) {
        console.error('❌ Failed to reload schema via RPC:', error.message);
        console.log('👉 Please run this SQL manually in Supabase Dashboard SQL Editor:');
        console.log("NOTIFY pgrst, 'reload config';");
    } else {
        console.log('✅ Schema reload signal sent successfully.');
    }
}

reloadSchema();
