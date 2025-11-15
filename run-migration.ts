/**
 * Script to run migration: Fix calendar events organizer_id
 *
 * Run with: npx tsx run-migration.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  console.error('Please set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  console.log('🔧 Running migration: Fix calendar events organizer_id\n');

  // Check current state
  console.log('📊 Checking current state...');
  const { count: nullCount } = await supabase
    .from('calendar_events')
    .select('*', { count: 'exact', head: true })
    .is('organizer_id', null)
    .not('created_by', 'is', null);

  console.log(`   Found ${nullCount} events with NULL organizer_id\n`);

  if (nullCount === 0) {
    console.log('✅ All events already have organizer_id. Nothing to do!');
    return;
  }

  // Get events that need fixing
  const { data: eventsToFix, error: fetchError } = await supabase
    .from('calendar_events')
    .select('id, created_by, title')
    .is('organizer_id', null)
    .not('created_by', 'is', null);

  if (fetchError) {
    console.error('❌ Error fetching events:', fetchError);
    return;
  }

  console.log(`🔄 Updating ${eventsToFix?.length} events...\n`);

  let successCount = 0;
  let errorCount = 0;

  // Update each event
  for (const event of eventsToFix || []) {
    try {
      // Get user info
      const { data: userData } = await supabase
        .from('users')
        .select('full_name, email')
        .eq('id', event.created_by)
        .single();

      // Get auth user email as fallback
      const { data: authData } = await supabase.auth.admin.getUserById(event.created_by);

      const organizerName = userData?.full_name || authData.user?.email || 'Unknown';
      const organizerEmail = userData?.email || authData.user?.email || '';

      // Update event
      const { error: updateError } = await supabase
        .from('calendar_events')
        .update({
          organizer_id: event.created_by,
          organizer_name: organizerName,
          organizer_email: organizerEmail,
        })
        .eq('id', event.id);

      if (updateError) {
        console.error(`   ❌ Failed to update "${event.title}":`, updateError.message);
        errorCount++;
      } else {
        console.log(`   ✅ Updated: "${event.title}"`);
        successCount++;
      }
    } catch (error) {
      console.error(`   ❌ Error updating "${event.title}":`, error);
      errorCount++;
    }
  }

  console.log('\n📊 Migration Results:');
  console.log(`   ✅ Success: ${successCount} events`);
  console.log(`   ❌ Failed: ${errorCount} events`);

  // Verify
  const { count: remainingNull } = await supabase
    .from('calendar_events')
    .select('*', { count: 'exact', head: true })
    .is('organizer_id', null)
    .not('created_by', 'is', null);

  console.log(`   📋 Remaining NULL: ${remainingNull} events\n`);

  if (remainingNull === 0) {
    console.log('🎉 Migration completed successfully!');
  } else {
    console.log('⚠️  Some events still need to be fixed manually.');
  }
}

// Run migration
runMigration()
  .then(() => {
    console.log('\n✅ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  });
