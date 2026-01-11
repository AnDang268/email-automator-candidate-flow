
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
    console.log('Fetching user with email "ancldt85@gmail.com" (from screenshot)...');
    const { data: users, error: userError } = await supabase.from('profiles').select('id, email, role_code').eq('email', 'ancldt85@gmail.com').maybeSingle();

    if (userError) {
        console.error('Error finding user:', userError);
        return;
    }

    if (!users) {
        console.log('User ancldt85@gmail.com not found, trying to listing first 5 users to find "Phan Minh Tuấn"');
        const { data: allUsers } = await supabase.from('profiles').select('id, email, full_name, role_code').limit(5);
        console.table(allUsers);
        return;
    }

    const userId = users.id;
    const roleCode = users.role_code;
    console.log(`Found user: ${users.email} (${userId}), Role: ${roleCode}`);

    // Check Role Permissions for company_wiki
    console.log('\n--- Checking Role Permissions (company_wiki) ---');
    const { data: rolePerms } = await supabase
        .from('role_permissions')
        .select('*, permissions(code, module, name)')
        .eq('role_id', (await supabase.from('roles').select('id').eq('code', roleCode).single()).data.id)
        .eq('granted', true);

    const wikiRolePerms = rolePerms?.filter((p: any) => p.permissions?.module === 'company_wiki');
    console.log('Company Wiki Role Permissions:', wikiRolePerms?.length ? wikiRolePerms : 'None');

    // Check User Permissions for company_wiki
    console.log('\n--- Checking User Permissions (company_wiki) ---');
    const { data: userPerms } = await supabase
        .from('user_permissions')
        .select('*, permissions(code, module, name)')
        .eq('user_id', userId)
        .eq('granted', true);

    const wikiUserPerms = userPerms?.filter((p: any) => p.permissions?.module === 'company_wiki');
    console.log('Company Wiki User Permissions:', wikiUserPerms?.length ? wikiUserPerms : 'None');

    // Check get_user_sidebar_menu result
    console.log('\n--- Checking get_user_sidebar_menu RPC result ---');
    const { data: menu } = await supabase.rpc('get_user_sidebar_menu', { p_user_id: userId });
    console.dir(menu, { depth: null });
}

run();
