/**
 * Script to apply calendar RPC functions fix migration
 * Run with: node apply-calendar-fix-migration.mjs
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load environment variables manually from .env file
function loadEnv() {
  try {
    const envFile = readFileSync(join(__dirname, '.env'), 'utf-8');
    const env = {};
    envFile.split('\n').forEach(line => {
      const match = line.match(/^([^=:#]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        let value = match[2].trim();
        // Remove quotes if present
        value = value.replace(/^["'](.*)["']$/, '$1');
        env[key] = value;
      }
    });
    return env;
  } catch (error) {
    return {};
  }
}

const env = loadEnv();
const supabaseUrl = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env file');
  process.exit(1);
}

async function applyMigration() {
  try {
    console.log('📄 Reading migration file...');
    const migrationPath = join(__dirname, 'supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    console.log('🔄 Applying migration to database...');
    console.log('Migration file:', migrationPath);
    console.log('');

    // Use Supabase SQL Editor endpoint via REST API
    // Note: This requires a custom RPC function or direct database access
    // We'll use the REST API to execute SQL

    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        sql_string: migrationSQL
      })
    });

    if (!response.ok) {
      // If exec_sql doesn't exist, try alternative approach
      if (response.status === 404) {
        console.log('⚠️  exec_sql function not found, trying alternative method...');
        console.log('');
        console.log('Please run this migration manually:');
        console.log('1. Go to https://gfsokdunlgahmjdarwaf.supabase.co/project/_/sql');
        console.log('2. Copy and paste the content of:');
        console.log('   supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql');
        console.log('3. Click "Run"');
        console.log('');
        console.log('Or use the Supabase CLI:');
        console.log('   npx supabase db push');
        return;
      }

      const error = await response.text();
      console.error('❌ Error applying migration:', error);
      throw new Error(error);
    }

    const result = await response.json();
    console.log('✅ Migration applied successfully!');
    console.log('');
    console.log('Fixed issues:');
    console.log('  ✓ is_room_available function signature updated');
    console.log('  ✓ google_calendar_config RLS policies recreated');
    console.log('  ✓ meeting_rooms.is_available column verified');
    console.log('  ✓ get_accessible_calendar_events function verified');
    console.log('');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.log('');
    console.log('📝 Manual migration steps:');
    console.log('1. Go to Supabase SQL Editor: https://gfsokdunlgahmjdarwaf.supabase.co/project/_/sql');
    console.log('2. Copy content from: supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql');
    console.log('3. Paste and run in SQL Editor');
    console.log('');
    process.exit(1);
  }
}

applyMigration();
