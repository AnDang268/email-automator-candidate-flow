
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
    console.log('Checking for role "print_staff"...');
    const { data: role, error } = await supabase.from('roles').select('*').eq('code', 'print_staff').maybeSingle();

    if (role) {
        console.log('✅ Role "print_staff" exists:', role.name);
    } else {
        console.log('❌ Role "print_staff" does NOT exist yet.');
    }

    // Check phanminhtuan
    const { data: user } = await supabase.from('profiles').select('email, role_code').eq('email', 'phanminhtuan151293@gmail.com').maybeSingle();
    if (user) {
        console.log(`User ${user.email} is currently role: ${user.role_code}`);
    }
}

run();
