/**
 * Quick check if contract_notifications table is accessible
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function quickCheck() {
  console.log('🔍 Quick Check: contract_notifications table\n');

  try {
    // Test 1: Simple count query
    const { count, error } = await supabase
      .from('contract_notifications')
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.log('❌ ERROR:', error.message);
      console.log('Code:', error.code);
      console.log('Details:', error.details);

      if (error.message?.includes('does not exist') || error.code === 'PGRST116') {
        console.log('\n⚠️  TABLE DOES NOT EXIST!');
        console.log('\n📋 Action required:');
        console.log('1. Open: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql');
        console.log('2. Run: database/migrations/003_create_contract_notifications.sql');
      } else if (error.message?.includes('permission') || error.message?.includes('RLS')) {
        console.log('\n⚠️  PERMISSION/RLS ISSUE!');
        console.log('\n📋 Check RLS policies in Supabase Dashboard');
      }

      process.exit(1);
    }

    console.log('✅ SUCCESS: Table is accessible');
    console.log(`📊 Current records: ${count || 0}`);
    console.log('\n🎉 contract_notifications table is working correctly!');
    console.log('\n🔔 NotificationBell component should work without errors.');

  } catch (err) {
    console.error('❌ Unexpected error:', err);
    process.exit(1);
  }
}

quickCheck();
