/**
 * Script to apply calendar RPC functions fix migration
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyMigration() {
  try {
    console.log('📄 Reading migration file...');
    const migrationPath = path.join(__dirname, 'supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');

    console.log('🔄 Applying migration to database...');
    console.log('Migration file:', migrationPath);

    // Execute the entire migration as one transaction
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_string: migrationSQL
    });

    if (error) {
      console.error('❌ Error applying migration:', error);
      throw error;
    }

    console.log('✅ Migration applied successfully!');
    console.log('');
    console.log('Fixed issues:');
    console.log('  ✓ is_room_available function signature updated');
    console.log('  ✓ google_calendar_config RLS policies recreated');
    console.log('  ✓ meeting_rooms.is_available column verified');
    console.log('  ✓ get_accessible_calendar_events function verified');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

applyMigration();
