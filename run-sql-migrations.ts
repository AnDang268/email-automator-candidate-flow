/**
 * Script to run SQL migrations on Supabase
 * Run with: npx tsx run-sql-migrations.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  console.error('Please set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runSQLMigration(filePath: string) {
  console.log(`\n📄 Running migration: ${path.basename(filePath)}`);

  try {
    // Read SQL file
    const sql = fs.readFileSync(filePath, 'utf-8');

    // Execute SQL via RPC (Supabase doesn't support direct SQL execution)
    // We need to use the Postgres REST API or connection string
    // For now, let's try using raw SQL execution

    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      console.error(`   ❌ Error:`, error.message);
      return false;
    }

    console.log(`   ✅ Success`);
    return true;
  } catch (error: any) {
    console.error(`   ❌ Error:`, error.message);
    return false;
  }
}

async function main() {
  console.log('🚀 Running SQL Migrations\n');

  const migrations = [
    'supabase/migrations/20251216000000_add_is_system_user_to_profiles.sql',
    'supabase/migrations/20251216000001_update_handle_new_user_trigger.sql',
    'supabase/migrations/20260106000001_add_password_to_user_resources.sql',
    'supabase/migrations/20260107000001_ensure_access_url.sql',
    'supabase/migrations/20260106000007_create_asset_maintenance_logs.sql',
    'supabase/migrations/20260106000008_add_handover_type.sql',
    'supabase/migrations/20260106000009_add_user_resources_details.sql',
  ];

  let successCount = 0;
  let failCount = 0;

  for (const migration of migrations) {
    const success = await runSQLMigration(migration);
    if (success) {
      successCount++;
    } else {
      failCount++;
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`✅ Success: ${successCount} migrations`);
  console.log(`❌ Failed: ${failCount} migrations`);
  console.log('='.repeat(50));

  if (failCount > 0) {
    console.log('\n⚠️  Some migrations failed. Please run them manually via Supabase Dashboard:');
    console.log('   1. Go to https://app.supabase.com/project/_/sql');
    console.log('   2. Copy and paste the SQL from the migration files');
    console.log('   3. Execute each migration in order');
    process.exit(1);
  }
}

main()
  .then(() => {
    console.log('\n✅ All migrations completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Migration runner failed:', error);
    process.exit(1);
  });
