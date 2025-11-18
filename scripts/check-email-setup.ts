/**
 * Check Email Setup - Kiểm tra cấu hình email và templates
 *
 * Chạy: npx tsx scripts/check-email-setup.ts
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkEmailSetup() {
  console.log('\n🔍 CHECKING EMAIL SETUP...\n');
  console.log('='.repeat(80));

  let allOk = true;

  // ============================================================================
  // 1. Check Email Config (app_config table)
  // ============================================================================
  console.log('\n📧 1. EMAIL CONFIG (app_config):');
  console.log('-'.repeat(80));

  const requiredConfigKeys = [
    'smtp_host',
    'smtp_port',
    'smtp_secure',
    'smtp_username',
    'smtp_password',
    'smtp_from_email',
    'smtp_from_name'
  ];

  for (const key of requiredConfigKeys) {
    const { data, error } = await supabase
      .from('app_config')
      .select('key, value')
      .eq('key', key)
      .maybeSingle();

    if (error) {
      console.log(`   ❌ ${key}: ERROR - ${error.message}`);
      allOk = false;
    } else if (!data) {
      console.log(`   ❌ ${key}: MISSING`);
      allOk = false;
    } else {
      // Don't show sensitive values
      const displayValue = key.includes('password') ? '***' : (data.value || 'empty');
      console.log(`   ✅ ${key}: ${displayValue}`);
    }
  }

  // ============================================================================
  // 2. Check Email Templates
  // ============================================================================
  console.log('\n📝 2. EMAIL TEMPLATES:');
  console.log('-'.repeat(80));

  const requiredTemplates = [
    'TEMPLATE_INTERVIEWER_ASSIGNMENT',
    'TEMPLATE_INTERVIEW_INVITATION'
  ];

  for (const templateCode of requiredTemplates) {
    const { data, error } = await supabase
      .from('email_templates')
      .select('template_code, template_name, is_active, subject_template')
      .eq('template_code', templateCode)
      .maybeSingle();

    if (error) {
      console.log(`   ❌ ${templateCode}: ERROR - ${error.message}`);
      allOk = false;
    } else if (!data) {
      console.log(`   ❌ ${templateCode}: MISSING`);
      allOk = false;
    } else if (!data.is_active) {
      console.log(`   ⚠️  ${templateCode}: EXISTS but INACTIVE`);
      allOk = false;
    } else {
      console.log(`   ✅ ${templateCode}: ${data.template_name}`);
      console.log(`      Subject: "${data.subject_template}"`);
    }
  }

  // ============================================================================
  // 3. Check Calendar Events Trigger
  // ============================================================================
  console.log('\n🗓️  3. CALENDAR EVENTS TRIGGER:');
  console.log('-'.repeat(80));

  const { data: triggerData, error: triggerError } = await supabase
    .rpc('pg_get_triggerdef', { trigger_oid: 'trigger_auto_create_calendar_event_for_interview'::regclass })
    .maybeSingle();

  if (triggerError) {
    // Try alternative check
    const { data: functions } = await supabase
      .from('pg_proc')
      .select('proname')
      .eq('proname', 'auto_create_calendar_event_for_interview')
      .maybeSingle();

    if (functions) {
      console.log('   ✅ Trigger function exists: auto_create_calendar_event_for_interview');
    } else {
      console.log('   ❌ Trigger function NOT FOUND');
      allOk = false;
    }
  } else if (triggerData) {
    console.log('   ✅ Trigger exists and is active');
  }

  // ============================================================================
  // 4. Check Duplicate Calendar Events
  // ============================================================================
  console.log('\n⚠️  4. DUPLICATE CALENDAR EVENTS CHECK:');
  console.log('-'.repeat(80));

  const { data: duplicates, error: dupError } = await supabase.rpc('check_duplicate_calendar_events', {
    sql: `
      SELECT
        interview_schedule_id,
        COUNT(*) as duplicate_count
      FROM calendar_events
      WHERE interview_schedule_id IS NOT NULL
      GROUP BY interview_schedule_id
      HAVING COUNT(*) > 1
    `
  });

  // Manual check since RPC might not work
  const { count: duplicateCount } = await supabase
    .from('calendar_events')
    .select('interview_schedule_id', { count: 'exact', head: true })
    .not('interview_schedule_id', 'is', null);

  if (duplicateCount && duplicateCount > 0) {
    console.log(`   ⚠️  Found ${duplicateCount} calendar events with interview_schedule_id`);
    console.log('   Run this query to check duplicates:');
    console.log(`
      SELECT interview_schedule_id, COUNT(*) as count
      FROM calendar_events
      WHERE interview_schedule_id IS NOT NULL
      GROUP BY interview_schedule_id
      HAVING COUNT(*) > 1;
    `);
  } else {
    console.log('   ✅ No duplicate calendar events found');
  }

  // ============================================================================
  // 5. Check Recent Email Logs
  // ============================================================================
  console.log('\n📨 5. RECENT EMAIL LOGS (last 10):');
  console.log('-'.repeat(80));

  const { data: recentEmails, error: emailError } = await supabase
    .from('email_logs')
    .select('status, recipient_email, subject, sent_at, template_code, error_message')
    .order('sent_at', { ascending: false })
    .limit(10);

  if (emailError) {
    console.log(`   ❌ Error fetching email logs: ${emailError.message}`);
  } else if (!recentEmails || recentEmails.length === 0) {
    console.log('   ℹ️  No email logs found (email sending might not have been tested)');
  } else {
    for (const email of recentEmails) {
      const statusIcon = email.status === 'SENT' ? '✅' : '❌';
      const timestamp = new Date(email.sent_at).toLocaleString('vi-VN');
      console.log(`   ${statusIcon} ${timestamp} - ${email.status}`);
      console.log(`      To: ${email.recipient_email}`);
      console.log(`      Template: ${email.template_code || 'N/A'}`);
      console.log(`      Subject: ${email.subject}`);
      if (email.error_message) {
        console.log(`      Error: ${email.error_message}`);
      }
      console.log('');
    }
  }

  // ============================================================================
  // Summary
  // ============================================================================
  console.log('\n' + '='.repeat(80));
  if (allOk) {
    console.log('✅ ALL CHECKS PASSED - Email system is configured correctly!');
  } else {
    console.log('⚠️  SOME CHECKS FAILED - Please fix the issues above');
    console.log('\n📖 TROUBLESHOOTING:');
    console.log('   1. Run FIX_DUPLICATE_AND_EMAIL.sql to fix missing templates');
    console.log('   2. Check app_config table for SMTP settings');
    console.log('   3. Ensure email templates are active');
  }
  console.log('='.repeat(80) + '\n');
}

checkEmailSetup().catch(console.error);
