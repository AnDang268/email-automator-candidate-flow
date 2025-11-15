/**
 * Test if calendar sharing migration has been applied
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testMigration() {
  console.log('🧪 Testing calendar sharing migration...\n');

  // Test 1: Check if calendar_shares table exists
  console.log('1️⃣ Checking if calendar_shares table exists...');
  const { data: sharesData, error: sharesError } = await supabase
    .from('calendar_shares')
    .select('id')
    .limit(1);

  if (sharesError) {
    console.log('   ❌ calendar_shares table not found:', sharesError.message);
  } else {
    console.log('   ✅ calendar_shares table exists');
  }

  // Test 2: Check if views exist
  console.log('\n2️⃣ Checking if my_shared_calendars view exists...');
  const { data: mySharesData, error: mySharesError } = await supabase
    .from('my_shared_calendars')
    .select('id')
    .limit(1);

  if (mySharesError) {
    console.log('   ❌ my_shared_calendars view not found:', mySharesError.message);
  } else {
    console.log('   ✅ my_shared_calendars view exists');
  }

  console.log('\n3️⃣ Checking if calendars_shared_with_me view exists...');
  const { data: sharedWithMeData, error: sharedWithMeError } = await supabase
    .from('calendars_shared_with_me')
    .select('id')
    .limit(1);

  if (sharedWithMeError) {
    console.log('   ❌ calendars_shared_with_me view not found:', sharedWithMeError.message);
  } else {
    console.log('   ✅ calendars_shared_with_me view exists');
  }

  // Test 3: Try to call get_accessible_calendar_events RPC
  console.log('\n4️⃣ Testing get_accessible_calendar_events RPC function...');
  const testUserId = '00000000-0000-0000-0000-000000000000'; // Dummy UUID
  const { data: eventsData, error: eventsError } = await supabase
    .rpc('get_accessible_calendar_events', {
      user_uuid: testUserId,
      start_date_param: '2025-01-01',
      end_date_param: '2025-12-31'
    });

  if (eventsError) {
    console.log('   ❌ RPC function error:', eventsError.message);
    console.log('   Details:', eventsError);
  } else {
    console.log('   ✅ RPC function exists and is callable');
    console.log(`   Found ${eventsData?.length || 0} events for test user`);
  }

  // Test 4: Check if calendar_events table exists
  console.log('\n5️⃣ Checking calendar_events table...');
  const { data: calEventsData, error: calEventsError } = await supabase
    .from('calendar_events')
    .select('id, title, organizer_id')
    .limit(5);

  if (calEventsError) {
    console.log('   ❌ Error querying calendar_events:', calEventsError.message);
  } else {
    console.log('   ✅ calendar_events table accessible');
    console.log(`   Found ${calEventsData?.length || 0} events in database`);
    if (calEventsData && calEventsData.length > 0) {
      console.log('   Sample events:', calEventsData);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('Summary:');
  console.log('='.repeat(60));

  if (sharesError || mySharesError || sharedWithMeError || eventsError) {
    console.log('❌ MIGRATION NOT APPLIED - Some components are missing');
    console.log('\nTo apply the migration:');
    console.log('1. Go to Supabase dashboard: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf');
    console.log('2. Navigate to SQL Editor');
    console.log('3. Copy and paste the contents of:');
    console.log('   supabase/migrations/20251115120000_add_calendar_sharing.sql');
    console.log('4. Execute the SQL');
  } else {
    console.log('✅ MIGRATION APPLIED - All components are present');
  }
}

testMigration().catch(console.error);
