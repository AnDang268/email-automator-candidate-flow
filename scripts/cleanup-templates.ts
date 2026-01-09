
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function cleanupTemplates() {
    console.log('🧹 Cleaning up duplicate templates...');

    try {
        // 1. Delete ALL system templates (to remove duplicates)
        const { error: delError } = await supabase.from('printing_templates').delete().eq('is_system', true);
        if (delError) throw delError;
        console.log('✅ Removed existing system templates.');

        // 2. Delete templates that might have been accidentally inserted as custom but have system names
        // List of system names
        const systemTypos = [
            '1 Tem 50x50mm (Standard)',
            '2 Tem 35x22mm (Shop/Tạp hóa)',
            '2 Tem 50x30mm (Vận chuyển)',
            '3 Tem 35x22mm (Siêu thị)'
        ];

        const { error: delCustomError } = await supabase.from('printing_templates')
            .delete()
            .in('name', systemTypos); // This deletes ANY template with these names, regardless of is_system

        if (delCustomError) throw delCustomError;
        console.log('✅ Removed potential duplicate/ghost system templates.');

        // 3. Re-Insert correct System Templates
        const { error: insError } = await supabase.from('printing_templates').insert([
            { name: '1 Tem 50x50mm (Standard)', label_width: 50, label_height: 50, paper_width: '105mm', is_system: true },
            { name: '2 Tem 35x22mm (Shop/Tạp hóa)', label_width: 35, label_height: 22, paper_width: '75mm', is_system: true },
            { name: '2 Tem 50x30mm (Vận chuyển)', label_width: 50, label_height: 30, paper_width: '105mm', is_system: true },
            { name: '3 Tem 35x22mm (Siêu thị)', label_width: 35, label_height: 22, paper_width: '110mm', is_system: true }
        ]);

        if (insError) throw insError;
        console.log('✅ Re-seeded fresh system templates.');

    } catch (e) {
        console.error('❌ Cleanup failed:', e);
    }
}

cleanupTemplates();
