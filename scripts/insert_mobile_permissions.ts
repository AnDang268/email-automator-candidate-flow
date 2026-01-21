
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function insertPermissions() {
    console.log('Inserting mobile_scanner permissions...');

    const permissions = [
        // Level 0
        {
            code: 'mobile_scanner',
            name: 'Mobile Scanner',
            description: 'Quản lý tính năng Mobile Scanner',
            level: 0,
            metadata: { ui_label: 'Mobile Scanner', ui_order: 90 }
        },
        // Level 1
        {
            code: 'mobile_scanner.view',
            name: 'View Mobile Scanner',
            description: 'Xem tính năng Mobile Scanner',
            level: 1,
            parent_code: 'mobile_scanner'
        },
        {
            code: 'mobile_scanner.add',
            name: 'Create Tickets',
            description: 'Tạo phiếu kiểm kê mới',
            level: 1,
            parent_code: 'mobile_scanner'
        },
        {
            code: 'mobile_scanner.edit',
            name: 'Edit Tickets',
            description: 'Chỉnh sửa phiếu kiểm kê',
            level: 1,
            parent_code: 'mobile_scanner'
        },
        {
            code: 'mobile_scanner.delete',
            name: 'Delete Tickets',
            description: 'Xóa phiếu kiểm kê',
            level: 1,
            parent_code: 'mobile_scanner'
        }
    ];

    // We can't use bulk insert easily if we need to link parent_id, but the schema seems to use parent_id (UUID) not parent_code.
    // We need to fetch the parent ID after inserting.
    // OR maybe it uses parent_code? The simple script inspect just showed basic cols.
    // Let's assume we insert level 0 first, get its ID, then insert level 1 using that ID.

    // 1. Insert Level 0
    const { data: parentData, error: parentError } = await supabase
        .from('permissions')
        .upsert({
            code: 'mobile_scanner',
            name: 'Mobile Scanner',
            description: 'Quản lý tính năng Mobile Scanner',
            level: 0,
            metadata: { ui_label: 'Mobile Scanner', ui_order: 90 },
            is_active: true
        }, { onConflict: 'code' })
        .select()
        .single();

    if (parentError) {
        console.error('Error inserting parent permission:', parentError);
        return;
    }

    console.log('Parent permission upserted:', parentData);
    const parentId = parentData.id;

    // 2. Insert Level 1
    const children = [
        { code: 'mobile_scanner.view', name: 'View Mobile Scanner', description: 'Xem tính năng Mobile Scanner' },
        { code: 'mobile_scanner.add', name: 'Create Tickets', description: 'Tạo phiếu kiểm kê mới' },
        { code: 'mobile_scanner.edit', name: 'Edit Tickets', description: 'Chỉnh sửa phiếu kiểm kê' },
        { code: 'mobile_scanner.delete', name: 'Delete Tickets', description: 'Xóa phiếu kiểm kê' },
    ];

    for (const child of children) {
        const { error: childError } = await supabase
            .from('permissions')
            .upsert({
                code: child.code,
                name: child.name,
                description: child.description,
                level: 1,
                parent_id: parentId,
                is_active: true,
                metadata: {}
            }, { onConflict: 'code' });

        if (childError) {
            console.error(`Error inserting child permission ${child.code}:`, childError);
        } else {
            console.log(`Inserted/Updated: ${child.code}`);
        }
    }

    console.log('Done.');
}

insertPermissions();
