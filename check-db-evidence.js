#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkAllDatabaseTables() {
  console.log('🔍 KIỂM TRA DATABASE THẬT - ALL TABLES');
  console.log('================================================');

  // Check app_config
  try {
    const { data: appConfig, error: appError, count: appCount } = await supabase
      .from('app_config')
      .select('*', { count: 'exact' });

    console.log('📊 app_config table:');
    console.log('  - Records:', appCount || 0);
    if (appConfig && appConfig.length > 0) {
      console.log('  - Sample data:');
      appConfig.slice(0, 3).forEach(item =>
        console.log(`    ${item.category || 'null'}.${item.key}: ${(item.value || '').substring(0, 30)}...`)
      );
    } else {
      console.log('  - NO DATA FOUND');
    }
  } catch (e) {
    console.log('❌ app_config error:', e.message);
  }

  // Check email_templates
  try {
    const { data: templates, error: templatesError, count: templatesCount } = await supabase
      .from('email_templates')
      .select('template_code, template_name', { count: 'exact' });

    console.log('\n📧 email_templates table:');
    console.log('  - Records:', templatesCount || 0);
    if (templates && templates.length > 0) {
      console.log('  - Templates:');
      templates.slice(0, 5).forEach(item =>
        console.log(`    ${item.template_code}: ${item.template_name}`)
      );
    } else {
      console.log('  - NO DATA FOUND');
    }
  } catch (e) {
    console.log('❌ email_templates error:', e.message);
  }

  // Check company_info
  try {
    const { data: company, error: companyError, count: companyCount } = await supabase
      .from('company_info')
      .select('*', { count: 'exact' });

    console.log('\n🏢 company_info table:');
    console.log('  - Records:', companyCount || 0);
    if (company && company.length > 0) {
      console.log('  - Data exists: ✅');
      console.log('  - Company name:', company[0].company_name || 'N/A');
    } else {
      console.log('  - NO DATA FOUND');
    }
  } catch (e) {
    console.log('❌ company_info error:', e.message);
  }

  // Check candidates
  try {
    const { data: candidates, error: candidatesError, count: candidatesCount } = await supabase
      .from('candidates')
      .select('full_name', { count: 'exact' });

    console.log('\n👥 candidates table:');
    console.log('  - Records:', candidatesCount || 0);
  } catch (e) {
    console.log('❌ candidates error:', e.message);
  }

  console.log('\n================================================');
  console.log('✅ DATABASE EVIDENCE REPORT COMPLETED');
}

checkAllDatabaseTables().catch(console.error);