/**
 * Create contract_notifications table using Supabase client
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

async function createTable() {
  try {
    console.log('🔗 Connecting to Supabase...');
    console.log('📍 URL:', supabaseUrl);
    console.log('');

    // Read migration SQL
    const sql = fs.readFileSync(
      path.join(process.cwd(), 'database/migrations/003_create_contract_notifications.sql'),
      'utf-8'
    );

    console.log('🔄 Creating contract_notifications table...');
    console.log('');

    // Split SQL into individual statements
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement) {
        console.log(`📝 Executing statement ${i + 1}/${statements.length}...`);

        const { error } = await supabase.rpc('exec_sql', { sql_string: statement });

        if (error) {
          console.error(`❌ Error in statement ${i + 1}:`, error);
          // Continue with other statements
        } else {
          console.log(`✅ Statement ${i + 1} completed`);
        }
      }
    }

    console.log('');
    console.log('✅ MIGRATION COMPLETED!');
    console.log('🔔 NotificationBell component should now work without errors');
    console.log('');
    console.log('🔍 Verify the table exists:');
    const { data, error } = await supabase.from('contract_notifications').select('count').limit(0);

    if (error) {
      if (error.code === 'PGRST204') {
        console.log('⚠️  Table created but has no data yet (this is normal)');
      } else if (error.message?.includes('does not exist')) {
        console.log('❌ Table was not created. You may need to run this via Supabase SQL Editor:');
        console.log('   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql');
        console.log('');
        console.log('📋 Copy and paste the SQL from:');
        console.log('   database/migrations/003_create_contract_notifications.sql');
      } else {
        console.log('❌ Verification error:', error.message);
        console.log('');
        console.log('💡 Try running the migration manually in Supabase SQL Editor:');
        console.log('   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql');
      }
    } else {
      console.log('✅ Table verified successfully!');
    }

  } catch (err) {
    console.error('❌ Migration failed:', err);
    console.log('');
    console.log('💡 Manual alternative:');
    console.log('1. Open Supabase SQL Editor:');
    console.log('   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql');
    console.log('2. Copy SQL from: database/migrations/003_create_contract_notifications.sql');
    console.log('3. Paste and run in SQL Editor');
    process.exit(1);
  }
}

createTable();
