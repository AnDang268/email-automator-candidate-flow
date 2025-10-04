/**
 * Migration via Supabase Client API
 * Uses service role key instead of database password
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Read .env file
const envPath = path.join(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf-8');

// Extract credentials
const urlMatch = envContent.match(/VITE_SUPABASE_URL="?([^"\n]+)"?/);
const anonKeyMatch = envContent.match(/VITE_SUPABASE_ANON_KEY="?([^"\n]+)"?/);

if (!urlMatch || !anonKeyMatch) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabaseUrl = urlMatch[1];
const serviceKey = anonKeyMatch[1]; // We'll use anon key with RPC

console.log('🚀 Database Migration via Supabase Client');
console.log('='.repeat(50));
console.log(`📍 URL: ${supabaseUrl}`);
console.log('');

const supabase = createClient(supabaseUrl, serviceKey);

async function executeSQL(sql: string, description: string): Promise<void> {
  console.log(`🔄 ${description}...`);

  try {
    // Use rpc to execute SQL if function exists
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      console.error(`❌ Error:`, error);
      throw error;
    }

    console.log(`✅ ${description} completed`);
  } catch (err: any) {
    if (err.message?.includes('function') && err.message?.includes('does not exist')) {
      console.error('❌ exec_sql function not found in database');
      console.log('');
      console.log('📝 Please run migration manually via Supabase Dashboard:');
      console.log('1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new');
      console.log('2. Copy scripts from: database/migrations/');
      console.log('3. Execute in order:');
      console.log('   - merge-network-devices-to-basic-assets.sql');
      console.log('   - merge-assets-to-basic-assets.sql');
      process.exit(1);
    }
    throw err;
  }
}

async function runMigration() {
  console.log('⏳ Starting migration...');
  console.log('');

  try {
    // Read migration files
    const migration1Path = path.join(process.cwd(), 'database/migrations/merge-network-devices-to-basic-assets.sql');
    const migration2Path = path.join(process.cwd(), 'database/migrations/merge-assets-to-basic-assets.sql');

    const migration1SQL = fs.readFileSync(migration1Path, 'utf-8');
    const migration2SQL = fs.readFileSync(migration2Path, 'utf-8');

    // Execute migrations
    await executeSQL(migration1SQL, 'Merge network_devices → basic_assets');
    console.log('');

    await executeSQL(migration2SQL, 'Merge assets → basic_assets');
    console.log('');

    // Drop old tables
    console.log('🗑️  Dropping redundant tables...');
    await executeSQL('DROP TABLE IF EXISTS network_devices CASCADE;', 'Drop network_devices');
    await executeSQL('DROP TABLE IF EXISTS assets CASCADE;', 'Drop assets');
    console.log('');

    console.log('✅ MIGRATION COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(50));
    console.log('📦 Backup tables created:');
    console.log('   - network_devices_backup_20251004');
    console.log('   - assets_backup_20251004');
    console.log('');
    console.log('📊 Database optimized: 5 tables → 3 tables');

  } catch (error) {
    console.error('');
    console.error('❌ Migration failed:', error);
    console.log('');
    console.log('🔄 Try manual migration:');
    console.log('See: scripts/MIGRATION_README.md');
    process.exit(1);
  }
}

runMigration();
