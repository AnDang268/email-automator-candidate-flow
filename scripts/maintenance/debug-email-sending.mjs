#!/usr/bin/env node
/**
 * Debug Email Sending - Check why emails are not being sent or logged
 *
 * Run: node debug-email-sending.mjs
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('🔍 Debugging Email Sending Issues...\n');

// 1. Check app_config email settings
console.log('1️⃣ Checking email config in app_config...');
const { data: emailConfig, error: configError } = await supabase
  .from('app_config')
  .select('key, value, category')
  .in('key', ['smtp_host', 'smtp_port', 'smtp_secure', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name'])
  .order('key');

if (configError) {
  console.error('❌ Error fetching email config:', configError);
} else if (!emailConfig || emailConfig.length === 0) {
  console.error('❌ No email config found in app_config!');
} else {
  console.log(`✅ Found ${emailConfig.length}/7 email config keys:`);
  emailConfig.forEach(item => {
    const displayValue = item.key === 'smtp_password'
      ? '***' + item.value.slice(-4)
      : item.value;
    console.log(`   - ${item.key}: ${displayValue}`);
  });

  const requiredKeys = ['smtp_host', 'smtp_port', 'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name'];
  const missingKeys = requiredKeys.filter(key => !emailConfig.find(c => c.key === key));

  if (missingKeys.length > 0) {
    console.warn('⚠️  Missing required keys:', missingKeys.join(', '));
  } else {
    console.log('✅ All required email config keys present');
  }
}

console.log('\n2️⃣ Checking email_logs table...');

// 2. Check if email_logs table exists
const { data: emailLogs, error: logsError } = await supabase
  .from('email_logs')
  .select('*')
  .order('sent_at', { ascending: false })
  .limit(10);

if (logsError) {
  console.error('❌ Error querying email_logs:', logsError.message);
  if (logsError.code === '42P01') {
    console.error('❌ email_logs table does not exist!');
    console.log('\n💡 Create email_logs table:');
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
  created_at TIMESTAMPTZ DEFAULT NOW()
);
    `);
  }
} else {
  console.log(`✅ email_logs table exists`);
  console.log(`   Total emails logged: ${emailLogs?.length || 0}`);

  if (emailLogs && emailLogs.length > 0) {
    console.log('\n   Recent emails:');
    emailLogs.slice(0, 5).forEach(log => {
      console.log(`   - [${log.status}] ${log.recipient_email}: ${log.subject || 'No subject'}`);
      if (log.error_message) {
        console.log(`     Error: ${log.error_message}`);
      }
    });
  } else {
    console.log('   ⚠️  No emails in log (not even failed ones)');
    console.log('   → Email sending might not be triggered at all');
  }
}

console.log('\n3️⃣ Checking interview_schedules with email tracking...');

// 3. Check interview schedules and invitation_sent_at
const { data: schedules, error: schedulesError } = await supabase
  .from('interview_schedules')
  .select('id, interview_round, interviewer_email, scheduled_date, status, invitation_sent_at, created_at')
  .order('created_at', { ascending: false })
  .limit(5);

if (schedulesError) {
  console.error('❌ Error fetching interview schedules:', schedulesError);
} else {
  console.log(`✅ Found ${schedules?.length || 0} recent interview schedules:`);

  if (schedules && schedules.length > 0) {
    schedules.forEach(s => {
      console.log(`\n   Schedule ${s.id.substring(0, 8)}:`);
      console.log(`   - Round: ${s.interview_round}`);
      console.log(`   - Interviewer: ${s.interviewer_email}`);
      console.log(`   - Date: ${s.scheduled_date}`);
      console.log(`   - Status: ${s.status}`);
      console.log(`   - Invitation sent: ${s.invitation_sent_at ? '✅ ' + s.invitation_sent_at : '❌ NOT SENT'}`);
    });

    const unsent = schedules.filter(s => !s.invitation_sent_at);
    if (unsent.length > 0) {
      console.log(`\n   ⚠️  ${unsent.length} schedules without invitation_sent_at`);
      console.log('   → Email notification might have failed');
    }
  }
}

console.log('\n4️⃣ Checking calendar_events for interview schedules...');

// 4. Check calendar events
const { data: calendarEvents, error: calendarError } = await supabase
  .from('calendar_events')
  .select('id, title, event_type, interview_schedule_id, start_date, status, created_at')
  .eq('event_type', 'interview')
  .order('created_at', { ascending: false })
  .limit(5);

if (calendarError) {
  console.error('❌ Error fetching calendar events:', calendarError);
} else {
  console.log(`✅ Found ${calendarEvents?.length || 0} recent interview calendar events`);

  if (calendarEvents && calendarEvents.length > 0) {
    calendarEvents.forEach(e => {
      console.log(`   - ${e.title} (${e.start_date}) - schedule_id: ${e.interview_schedule_id?.substring(0, 8) || 'N/A'}`);
    });
  } else {
    console.log('   ⚠️  No interview calendar events found');
    console.log('   → Calendar trigger might not be working');
  }
}

console.log('\n' + '='.repeat(60));
console.log('📊 SUMMARY & RECOMMENDATIONS');
console.log('='.repeat(60));

const issues = [];
const fixes = [];

if (!emailConfig || emailConfig.length < 7) {
  issues.push('Email config incomplete in app_config');
  fixes.push('Add missing SMTP config keys to app_config table');
}

if (logsError?.code === '42P01') {
  issues.push('email_logs table does not exist');
  fixes.push('Create email_logs table (see SQL above)');
}

if (emailLogs?.length === 0) {
  issues.push('No emails in email_logs (not even attempts)');
  fixes.push('Email sending function might not be called - check service code');
}

if (schedules?.some(s => !s.invitation_sent_at)) {
  issues.push('Some schedules missing invitation_sent_at timestamp');
  fixes.push('Email notification service not updating invitation_sent_at field');
}

if (!calendarEvents || calendarEvents.length === 0) {
  issues.push('No calendar events for interviews');
  fixes.push('Apply migration 20251118000000_fix_calendar_and_email_for_interviews.sql');
}

if (issues.length === 0) {
  console.log('✅ No obvious issues detected!');
  console.log('\nNext steps:');
  console.log('1. Test creating a new interview schedule');
  console.log('2. Check browser console for errors');
  console.log('3. Verify email arrives in inbox (check spam folder)');
} else {
  console.log('\n❌ Issues found:');
  issues.forEach((issue, i) => console.log(`${i + 1}. ${issue}`));

  console.log('\n🔧 Recommended fixes:');
  fixes.forEach((fix, i) => console.log(`${i + 1}. ${fix}`));
}

console.log('\n');
