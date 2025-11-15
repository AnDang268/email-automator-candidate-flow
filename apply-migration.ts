/**
 * Script to apply calendar sharing migration
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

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
    const migrationPath = path.join(__dirname, 'supabase/migrations/20251115120000_add_calendar_sharing.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');

    console.log('🔄 Applying migration to database...');

    // Split by statement (rough split, may need adjustment)
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--') && !s.startsWith('/*'));

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (!statement) continue;

      console.log(`  Executing statement ${i + 1}/${statements.length}...`);

      const { error } = await supabase.rpc('exec_sql', {
        sql_string: statement + ';'
      });

      if (error) {
        console.error(`  ❌ Error in statement ${i + 1}:`, error);
        throw error;
      }
    }

    console.log('✅ Migration applied successfully!');

    // Test if function exists
    console.log('\n🧪 Testing if get_accessible_calendar_events exists...');
    const { error: testError } = await supabase.rpc('get_accessible_calendar_events', {
      user_uuid: '00000000-0000-0000-0000-000000000000',
      start_date_param: '2025-01-01',
      end_date_param: '2025-12-31'
    });

    if (testError && !testError.message.includes('no rows')) {
      console.log('⚠️  Function test result:', testError);
    } else {
      console.log('✅ Function exists and is callable!');
    }

  } catch (error) {
    console.error('❌ Failed to apply migration:', error);
    process.exit(1);
  }
}

applyMigration();
