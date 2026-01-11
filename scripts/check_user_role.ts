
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
    const email = 'phanminhtuan151293@gmail.com';
    console.log(`Fetching user: ${email}...`);
    const { data: user, error } = await supabase.from('profiles').select('id, email, role_code, full_name').eq('email', email).maybeSingle();

    if (error || !user) {
        console.error('User not found or error:', error);
        return;
    }

    console.log(`User Found: ${user.full_name} (${user.email})`);
    console.log(`Role Code: ${user.role_code}`);

    // Check what permissions this role has
    const { data: rolePerms } = await supabase
        .from('role_permissions')
        .select('permissions(module, code, name)')
        .eq('role_id', (await supabase.from('roles').select('id').eq('code', user.role_code).single()).data.id)
        .eq('granted', true);

    const modules = [...new Set(rolePerms?.map((p: any) => p.permissions?.module))];
    console.log(`Role '${user.role_code}' gives access to modules:`, modules.join(', '));
}

run();
