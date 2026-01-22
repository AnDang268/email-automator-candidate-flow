
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || ''; // Using anon key, hope it has insert access or use service role if available

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase URL or Key");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const permissions = [
    { code: 'mobile_scanner.view', name: 'Xem Mobile Scanner', module: 'mobile_scanner', level: 10 },
    { code: 'mobile_scanner.create', name: 'Tạo phiếu kiểm kê', module: 'mobile_scanner', level: 20 },
    { code: 'mobile_scanner.edit', name: 'Sửa phiếu kiểm kê', module: 'mobile_scanner', level: 30 },
    { code: 'mobile_scanner.delete', name: 'Xóa phiếu kiểm kê', module: 'mobile_scanner', level: 40 },
];

async function insertPermissions() {
    console.log("Inserting mobile_scanner permissions...");

    for (const p of permissions) {
        const { error } = await supabase
            .from('permissions')
            .upsert({
                code: p.code,
                name: p.name,
                module: p.module,
                level: p.level,
                path: 'mobile_scanner'
            }, { onConflict: 'code' });

        if (error) {
            console.error(`Error inserting ${p.code}:`, error);
        } else {
            console.log(`Upserted ${p.code}`);
        }
    }
    console.log("Done.");
}

insertPermissions();
