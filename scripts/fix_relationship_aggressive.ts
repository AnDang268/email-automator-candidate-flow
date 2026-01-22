
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as fs from 'fs';

if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl!, supabaseServiceKey!);

async function fixRelationship() {
    console.log('Attempting to fix relationship and reload schema...');

    // 1. Check if scanned_by column exists
    // 2. Add FK if not exists
    // 3. Reload schema
    const sql = `
    DO $$
    BEGIN
        -- Add column if missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inventory_ticket_items' AND column_name = 'scanned_by') THEN
            ALTER TABLE "inventory_ticket_items" ADD COLUMN "scanned_by" uuid;
        END IF;

        -- Drop existing FK if it points to the wrong place or is broken
        ALTER TABLE "inventory_ticket_items" DROP CONSTRAINT IF EXISTS "inventory_ticket_items_scanned_by_fkey";
        
        -- Add FK to public.profiles
        ALTER TABLE "inventory_ticket_items" 
        ADD CONSTRAINT "inventory_ticket_items_scanned_by_fkey" 
        FOREIGN KEY ("scanned_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;
        
        -- Fix permission name
        UPDATE permissions SET name = 'Tạo phiếu kiểm kê (Thêm)' WHERE code = 'mobile_scanner.add';
    END $$;

    -- Force reload
    NOTIFY pgrst, 'reload schema';
    `;

    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
        console.error('❌ Failed to execute fix:', error);
    } else {
        console.log('✅ Fix executed. Data returned:', data);

        // Wait a bit and test join
        console.log('Waiting 3 seconds for schema reload...');
        setTimeout(async () => {
            const { data: testData, error: testError } = await supabase
                .from('inventory_ticket_items')
                .select('*, profiles(full_name)')
                .limit(1);

            if (testError) {
                console.error('❌ Test fetch still failing:', testError.message);
            } else {
                console.log('✅ Test fetch SUCCESSFUL!');
                console.log('Sample data:', testData);
            }
        }, 3000);
    }
}

fixRelationship();
