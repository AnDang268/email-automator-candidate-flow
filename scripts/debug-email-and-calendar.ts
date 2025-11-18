/**
 * Debug Email Sending & Calendar Event Creation
 *
 * Run: npx tsx scripts/debug-email-and-calendar.ts
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
  console.error('   Check .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  console.log('🔍 Debugging Interview Calendar & Email Issues...\n');

  // 1. Check app_config email settings
  console.log('1️⃣ Checking email config in app_config...');
  const { data: emailConfig, error: configError } = await supabase
    .from('app_config')
    .select('key, value, category')
    .in('key', ['smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name'])
    .order('key');

  if (configError) {
    console.error('❌ Error:', configError.message);
  } else if (!emailConfig || emailConfig.length === 0) {
    console.error('❌ No email config found!');
  } else {
    console.log(`✅ Found ${emailConfig.length}/7 email config keys:`);
    emailConfig.forEach(item => {
      const displayValue = item.key === 'smtp_password'
        ? '***' + (item.value as string).slice(-4)
        : item.value;
      console.log(`   ${item.key}: ${displayValue}`);
    });
  }

  // 2. Check trigger exists
  console.log('\n2️⃣ Checking calendar event trigger...');
  const { data: triggers, error: triggerError } = await supabase.rpc('exec_sql', {
    sql_query: `
      SELECT
        trigger_name,
        event_manipulation,
        action_timing
      FROM information_schema.triggers
      WHERE trigger_name = 'trigger_auto_create_calendar_event_for_interview'
    `
  });

  if (triggerError) {
    console.warn('⚠️  Cannot query triggers (exec_sql not available)');
    console.log('   Please check manually in Supabase Dashboard → Database → Triggers');
  } else if (!triggers || triggers.length === 0) {
    console.error('❌ Trigger NOT FOUND!');
    console.log('   → Need to apply migration: 20251118000000_fix_calendar_and_email_for_interviews.sql');
  } else {
    console.log('✅ Trigger exists:', triggers[0]);
  }

  // 3. Check RLS policies
  console.log('\n3️⃣ Checking RLS policies on calendar_events...');
  const { data: policies, error: policyError } = await supabase.rpc('exec_sql', {
    sql_query: `
      SELECT policyname, cmd
      FROM pg_policies
      WHERE tablename = 'calendar_events'
        AND policyname LIKE '%insert%'
      ORDER BY policyname
    `
  });

  if (policyError) {
    console.warn('⚠️  Cannot query policies');
  } else if (!policies || policies.length === 0) {
    console.error('❌ No INSERT policies found on calendar_events!');
  } else {
    console.log(`✅ Found ${policies.length} INSERT policies:`);
    policies.forEach((p: any) => console.log(`   - ${p.policyname}`));
  }

  // 4. Check recent interview schedules
  console.log('\n4️⃣ Checking recent interview schedules...');
  const { data: schedules, error: schedulesError } = await supabase
    .from('interview_schedules')
    .select('id, interview_round, interviewer_email, scheduled_date, status, invitation_sent_at, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  if (schedulesError) {
    console.error('❌ Error:', schedulesError.message);
  } else if (!schedules || schedules.length === 0) {
    console.log('   ℹ️  No interview schedules found');
  } else {
    console.log(`   Found ${schedules.length} recent schedules:\n`);
    schedules.forEach(s => {
      console.log(`   📅 ${s.interview_round} - ${s.scheduled_date}`);
      console.log(`      Interviewer: ${s.interviewer_email}`);
      console.log(`      Invitation sent: ${s.invitation_sent_at ? '✅ Yes' : '❌ NO'}`);
      console.log('');
    });
  }

  // 5. Check calendar events for those schedules
  console.log('5️⃣ Checking calendar events...');
  const { data: calendarEvents, error: calendarError } = await supabase
    .from('calendar_events')
    .select('id, title, interview_schedule_id, start_date, status')
    .eq('event_type', 'interview')
    .order('created_at', { ascending: false })
    .limit(5);

  if (calendarError) {
    console.error('❌ Error:', calendarError.message);
  } else if (!calendarEvents || calendarEvents.length === 0) {
    console.log('   ❌ NO calendar events found for interviews!');
    console.log('   → Calendar trigger not working or migration not applied');
  } else {
    console.log(`   ✅ Found ${calendarEvents.length} calendar events:\n`);
    calendarEvents.forEach(e => {
      console.log(`   📆 ${e.title}`);
      console.log(`      Date: ${e.start_date}`);
      console.log(`      Schedule ID: ${e.interview_schedule_id?.substring(0, 8) || 'N/A'}`);
      console.log('');
    });
  }

  // 6. Check email_logs
  console.log('6️⃣ Checking email_logs...');
  const { data: emailLogs, error: logsError } = await supabase
    .from('email_logs')
    .select('recipient_email, subject, status, sent_at, error_message')
    .order('sent_at', { ascending: false })
    .limit(10);

  if (logsError) {
    if (logsError.code === '42P01') {
      console.error('❌ email_logs table DOES NOT EXIST!');
      console.log('\n   Create it with:');
      console.log(`
CREATE TABLE IF NOT EXISTS email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email TEXT NOT NULL,
  subject TEXT,
  email_body TEXT,
  status TEXT DEFAULT 'PENDING',
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  template_used TEXT,
  template_variables_complete BOOLEAN DEFAULT false,
  error_message TEXT,
  application_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to view email logs" ON email_logs
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert email logs" ON email_logs
  FOR INSERT TO authenticated WITH CHECK (true);
      `);
    } else {
      console.error('❌ Error:', logsError.message);
    }
  } else if (!emailLogs || emailLogs.length === 0) {
    console.log('   ⚠️  No emails logged (not even attempts!)');
    console.log('   → Email service might not be called at all');
  } else {
    console.log(`   ✅ Found ${emailLogs.length} email logs:\n`);
    emailLogs.forEach(log => {
      console.log(`   📧 [${log.status}] ${log.recipient_email}`);
      console.log(`      Subject: ${log.subject || 'N/A'}`);
      if (log.error_message) {
        console.log(`      ❌ Error: ${log.error_message}`);
      }
      console.log('');
    });
  }

  // Summary
  console.log('='.repeat(70));
  console.log('📊 DIAGNOSIS & NEXT STEPS');
  console.log('='.repeat(70));

  const issues: string[] = [];
  const fixes: string[] = [];

  if (!emailConfig || emailConfig.length < 7) {
    issues.push('❌ Email config incomplete');
    fixes.push('Add missing SMTP keys to app_config');
  }

  if (!triggers || triggers.length === 0) {
    issues.push('❌ Calendar trigger not found');
    fixes.push('Apply migration: 20251118000000_fix_calendar_and_email_for_interviews.sql');
  }

  if ((!calendarEvents || calendarEvents.length === 0) && schedules && schedules.length > 0) {
    issues.push('❌ Interviews exist but NO calendar events');
    fixes.push('Apply migration to enable auto-create trigger');
  }

  if (logsError?.code === '42P01') {
    issues.push('❌ email_logs table missing');
    fixes.push('Create email_logs table (SQL provided above)');
  }

  if (emailLogs?.length === 0 && schedules && schedules.length > 0) {
    issues.push('❌ No email logs despite interviews existing');
    fixes.push('Check if email service is being called in InterviewSchedulingService');
  }

  if (schedules?.some(s => !s.invitation_sent_at)) {
    issues.push('⚠️  Some schedules missing invitation_sent_at');
    fixes.push('Email notification might have failed silently');
  }

  if (issues.length === 0) {
    console.log('\n✅ NO CRITICAL ISSUES DETECTED!\n');
    console.log('If emails still not working:');
    console.log('1. Check browser console for errors when scheduling');
    console.log('2. Verify SMTP credentials are correct');
    console.log('3. Check spam folder for emails');
    console.log('4. Test email directly via Email Config page\n');
  } else {
    console.log('\n❌ ISSUES FOUND:\n');
    issues.forEach((issue, i) => console.log(`${i + 1}. ${issue}`));

    console.log('\n🔧 FIXES NEEDED:\n');
    fixes.forEach((fix, i) => console.log(`${i + 1}. ${fix}`));

    console.log('\n📝 ACTION REQUIRED:\n');
    if (!triggers || triggers.length === 0 || (!calendarEvents || calendarEvents.length === 0)) {
      console.log('⚠️  MIGRATION NOT APPLIED!\n');
      console.log('Steps to apply:');
      console.log('1. Go to: https://gfsokdunlgahmjdarwaf.supabase.co');
      console.log('2. Navigate to: SQL Editor');
      console.log('3. Copy content of: supabase/migrations/20251118000000_fix_calendar_and_email_for_interviews.sql');
      console.log('4. Paste and click RUN');
      console.log('5. Re-run this debug script to verify\n');
    }

    if (logsError?.code === '42P01') {
      console.log('⚠️  email_logs TABLE MISSING!\n');
      console.log('Copy the CREATE TABLE SQL above and run in Supabase SQL Editor\n');
    }
  }

  console.log('');
}

main().catch(console.error);
