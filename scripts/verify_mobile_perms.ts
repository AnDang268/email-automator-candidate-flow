
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function check() {
    console.log('--- Checking Permission Records ---');
    // 1. Get mobile_scanner permission IDs
    const { data: perms } = await supabase
        .from('permissions')
        .select('id, code, path')
        .like('path', 'mobile_scanner%');

    if (!perms || perms.length === 0) {
        console.log('❌ No mobile_scanner permissions found in permissions table');
        return;
    }

    console.log(`Found ${perms.length} mobile_scanner permissions.`);
    const permIds = perms.map(p => p.id);

    // 2. Check Role Permissions
    console.log('\n--- Checking Role Grants ---');
    const { data: roles } = await supabase
        .from('roles')
        .select('id, code, name')
        .eq('is_active', true);

    if (!roles) return;

    for (const role of roles) {
        const { data: grants, error } = await supabase
            .from('role_permissions')
            .select('permission_id, granted')
            .eq('role_id', role.id)
            .in('permission_id', permIds);

        const grantedCount = grants?.filter(g => g.granted).length || 0;
        const totalMobile = perms.length;

        console.log(`Role: ${role.code.padEnd(20)} | Granted: ${grantedCount}/${totalMobile}`);

        if (grantedCount < totalMobile) {
            console.log(`   ⚠️  Missing grants for: ${role.code}`);
            // List missing
            const grantedIds = new Set(grants?.filter(g => g.granted).map(g => g.permission_id));
            perms.forEach(p => {
                if (!grantedIds.has(p.id)) console.log(`      - Missing: ${p.path}`);
            });
        }
    }
}

check();
