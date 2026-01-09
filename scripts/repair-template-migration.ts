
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

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials in .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function executeSql(sql: string) {
    console.log(`\nExecuting SQL:\n${sql.substring(0, 50)}...`);
    const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
    if (error) {
        console.error('❌ SQL Error:', error);
        throw error;
    }
    console.log('✅ Success');
}

async function runRepair() {
    console.log('🛠 Starting Repair Migration...');

    try {
        // 1. Create Table (Explicitly)
        await executeSql(`
            CREATE TABLE IF NOT EXISTS "public"."printing_templates" (
                "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
                "name" text NOT NULL,
                "label_width" integer NOT NULL,
                "label_height" integer NOT NULL,
                "paper_width" text NOT NULL,
                "is_system" boolean DEFAULT false,
                "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
            );
        `);

        // 2. Enable RLS
        await executeSql(`
            ALTER TABLE "public"."printing_templates" ENABLE ROW LEVEL SECURITY;
        `);

        // 3. Create Policies (Drop first to avoid exists error if partial run)
        // We use DO logic to avoid errors if policy doesn't exist? Or just try create?
        // Simpler: Just try create. If fails "already exists", we ignore?
        // Better: Drop if exists.

        await executeSql(`
            DROP POLICY IF EXISTS "Enable read access for all users" ON "public"."printing_templates";
            CREATE POLICY "Enable read access for all users" ON "public"."printing_templates"
            AS PERMISSIVE FOR SELECT TO public USING (true);
        `);

        await executeSql(`
            DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON "public"."printing_templates";
            CREATE POLICY "Enable insert for authenticated users only" ON "public"."printing_templates"
            AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (true);
        `);

        await executeSql(`
            DROP POLICY IF EXISTS "Enable delete for authenticated users only" ON "public"."printing_templates";
            CREATE POLICY "Enable delete for authenticated users only" ON "public"."printing_templates"
            AS PERMISSIVE FOR DELETE TO authenticated USING (true);
        `);

        // 4. Seed Data (Upsert safely)
        // We delete system templates first to avoid duplicates if re-running, then re-insert
        await executeSql(`
            DELETE FROM "public"."printing_templates" WHERE is_system = true;
            INSERT INTO "public"."printing_templates" ("name", "label_width", "label_height", "paper_width", "is_system")
            VALUES
                ('1 Tem 50x50mm (Standard)', 50, 50, '105mm', true),
                ('2 Tem 35x22mm (Shop/Tạp hóa)', 35, 22, '75mm', true),
                ('2 Tem 50x30mm (Vận chuyển)', 50, 30, '105mm', true),
                ('3 Tem 35x22mm (Siêu thị)', 35, 22, '110mm', true);
        `);

        console.log('✅ Repair completed successfully.');

    } catch (e) {
        console.error('❌ Repair failed:', e);
        process.exit(1);
    }
}

runRepair();
