import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

// Load env vars from .env
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  const migrationPath = path.join(process.cwd(), 'supabase/migrations/20260317000000_add_attachments_to_docsign.sql');
  console.log(`🚀 Running migration from ${migrationPath}...`);
  
  try {
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    
    // Split by semicolon and execute or use exec_sql if available
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      console.error('❌ Migration Error:', error);
      process.exit(1);
    }

    console.log('✅ Migration successful!', data);
  } catch (err) {
    console.error('❌ Fatal Error:', err);
    process.exit(1);
  }
}

runMigration();
