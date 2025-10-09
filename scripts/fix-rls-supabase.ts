/**
 * Fix RLS Policies using Supabase RPC
 * This script uses the Supabase client to run SQL directly via RPC
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing Supabase credentials in .env');
  console.error('   Required: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

// Create Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function fixRLSPolicies() {
  try {
    console.log('🔗 Connecting to Supabase...');
    console.log(`📍 Project: ${SUPABASE_URL}`);
    console.log('');

    // Read the migration SQL
    console.log('📖 Reading RLS migration file...');
    const sqlContent = fs.readFileSync(
      path.join(process.cwd(), 'database/migrations/fix-all-table-rls.sql'),
      'utf-8'
    );

    // Split the SQL into individual statements (excluding the test blocks)
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s =>
        s.length > 0 &&
        !s.startsWith('--') &&
        !s.startsWith('DO $$') &&
        !s.startsWith('SELECT') &&
        !s.includes('pg_policies')
      );

    console.log(`🔄 Applying ${statements.length} SQL statements...`);
    console.log('');

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];

      // Skip empty or comment-only statements
      if (!stmt || stmt.startsWith('--')) continue;

      try {
        // Execute via RPC query
        const { error } = await supabase.rpc('exec_sql', {
          sql_query: stmt + ';'
        }).throwOnError();

        if (error) {
          console.log(`⚠️  Statement ${i + 1} warning:`, error.message);
          errorCount++;
        } else {
          successCount++;
        }
      } catch (err: any) {
        // Some errors are expected (e.g., policy already exists)
        const msg = err.message || String(err);
        if (msg.includes('already exists') || msg.includes('does not exist')) {
          console.log(`ℹ️  Statement ${i + 1}: ${msg.substring(0, 80)}`);
          successCount++;
        } else {
          console.log(`❌ Statement ${i + 1} failed:`, msg);
          errorCount++;
        }
      }
    }

    console.log('');
    console.log(`✅ Completed! Success: ${successCount}, Errors: ${errorCount}`);
    console.log('');

    // Verify by checking table policies
    console.log('🔍 Verifying table access...');
    const tables = [
      'profiles', 'applications', 'email_logs', 'basic_assets',
      'user_resources', 'contracts', 'email_templates', 'hr_actions',
      'app_config', 'candidates', 'contract_notifications'
    ];

    for (const table of tables) {
      try {
        const { count, error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });

        if (error) {
          console.log(`❌ ${table}: ${error.message}`);
        } else {
          console.log(`✅ ${table}: ${count} rows accessible`);
        }
      } catch (err) {
        console.log(`❌ ${table}: ${err}`);
      }
    }

    console.log('');
    console.log('🎉 RLS Policy fix completed!');
    console.log('   All authenticated users should now have access to all tables.');
    console.log('');

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

fixRLSPolicies();
