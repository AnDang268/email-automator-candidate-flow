
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase URL or Key");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectPermissions() {
    console.log("Fetching first 10 permissions...");
    const { data, error } = await supabase
        .from('permissions')
        .select('code, path, module')
        .limit(10);

    if (error) {
        console.error("Error fetching permissions:", error);
        return;
    }

    console.log("Sample permissions:");
    console.table(data);
}

inspectPermissions();
