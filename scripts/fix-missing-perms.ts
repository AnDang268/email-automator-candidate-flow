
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

async function fix() {
    console.log('🔄 Finding missing permissions...');

    // 1. Get all mobile_scanner permissions
    const { data: perms } = await supabase
        .from('permissions')
        .select('id, path')
        .like('path', 'mobile_scanner%');

    if (!perms || perms.length === 0) {
        console.error('No permissions found');
        return;
    }

    // 2. Get all active roles
    const { data: roles } = await supabase
        .from('roles')
        .select('id, code')
        .eq('is_active', true);

    if (!roles) return;

    const toInsert = [];

    for (const role of roles) {
        // Get existing grants
        const { data: grants } = await supabase
            .from('role_permissions')
            .select('permission_id')
            .eq('role_id', role.id);

        const grantedIds = new Set(grants?.map(g => g.permission_id));

        for (const p of perms) {
            if (!grantedIds.has(p.id)) {
                console.log(`   ➕ Will grant '${p.path}' to role '${role.code}'`);
                toInsert.push({ role_id: role.id, permission_id: p.id, granted: true });
            }
        }
    }

    if (toInsert.length === 0) {
        console.log('✅ All roles have all mobile_scanner permissions.');
        return;
    }

    console.log(`\n🚀 Inserting ${toInsert.length} missing permissions...`);

    const { error } = await supabase
        .from('role_permissions')
        .insert(toInsert);

    if (error) {
        console.error('❌ Insert failed:', error);
    } else {
        console.log('✅ Successfully fixed missing permissions!');
    }
}

fix();
