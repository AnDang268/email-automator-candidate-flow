
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || ''; // Using anon key, hope it has read access or use service role if available from env

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase URL or Key");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkPermissions() {
    console.log("Checking permissions for 'mobile_scanner'...");
    const { data, error } = await supabase
        .from('permissions')
        .select('*')
        .ilike('code', 'mobile_scanner%');

    if (error) {
        console.error("Error fetching permissions:", error);
        return;
    }

    console.log(`Found ${data.length} permissions:`);
    data.forEach(p => console.log(`- ${p.code} (Module: ${p.module})`));

    if (data.length === 0) {
        console.log("WARNING: No mobile_scanner permissions found!");
    }
}

checkPermissions();
