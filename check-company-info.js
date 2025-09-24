#!/usr/bin/env node

/**
 * Check company_info table and create sample data if needed
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkCompanyInfo() {
  try {
    console.log('🔍 Checking company_info table...');

    const { data, error } = await supabase
      .from('company_info')
      .select('*')
      .limit(5);

    if (error) {
      console.error('❌ Error accessing company_info table:', error.message);

      if (error.message.includes('does not exist')) {
        console.log('💡 Table does not exist. Need to create it first.');
        return false;
      }

      return false;
    }

    if (!data || data.length === 0) {
      console.log('⚠️  company_info table exists but is empty');
      return await createSampleCompanyInfo();
    }

    console.log(`✅ Found ${data.length} company info records:`);
    data.forEach((record, index) => {
      console.log(`📄 Record ${index + 1}:`, {
        id: record.id,
        company_name: record.company_name,
        contact_email: record.contact_email,
        is_active: record.is_active
      });
    });

    return true;
  } catch (error) {
    console.error('❌ Error checking company_info:', error);
    return false;
  }
}

async function createSampleCompanyInfo() {
  console.log('📝 Creating sample company information...');

  const sampleCompanyData = {
    company_name: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
    company_name_en: 'Kien Thanh Tin Co., Ltd',
    tax_code: '0311814107',
    phone: '(028) 3751 9135',
    contact_email: 'nhansu@kienthanhtin.com',
    website: 'www.kienthanhtin.com',
    address: '30 đường số 5, Phường 11, Quận 6, TPHCM',
    address_branch_1: '66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh',
    hr_contact_name: 'Trần Thùy Ngọc',
    hr_contact_phone: '0919 534 349',
    hr_contact_email: 'nhansu@kienthanhtin.com',
    hr_manager_name: 'Trần Thùy Ngọc',
    hr_manager_title: 'Nhân viên Nhân sự hành chính',
    business_sector: 'Công nghệ thông tin',
    employee_count: '50-100',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    const { data, error } = await supabase
      .from('company_info')
      .upsert(sampleCompanyData)
      .select();

    if (error) {
      console.error('❌ Error creating sample company info:', error.message);
      return false;
    }

    console.log('✅ Sample company information created successfully!');
    console.log('📄 Created record:', {
      id: data[0].id,
      company_name: data[0].company_name,
      contact_email: data[0].contact_email
    });

    return true;
  } catch (error) {
    console.error('❌ Error in createSampleCompanyInfo:', error);
    return false;
  }
}

async function main() {
  console.log('🎯 Company Info Checker');
  console.log('==========================================');

  const success = await checkCompanyInfo();

  if (success) {
    console.log('\n🎉 Company information is available!');
    console.log('💡 The application should now display company data properly.');
  } else {
    console.log('\n❌ Company information setup failed');
    console.log('💡 You may need to create the company_info table first');
  }
}

main().catch(error => {
  console.error('❌ Script failed:', error);
});