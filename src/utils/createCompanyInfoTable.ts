/**
 * 🏢 CREATE COMPANY_INFO TABLE UTILITY
 * Tự động tạo company_info table và migrate data từ company_contacts
 */

import { supabase } from '@/integrations/supabase/client';

export async function createCompanyInfoTable() {
  console.log('🔧 Creating company_info table...');

  try {
    // 1. Lấy company data từ company_contacts trước
    const { data: companyData, error: fetchError } = await supabase
      .from('company_contacts')
      .select('company_name, company_full_name, company_address, company_branch_address, company_tax_code, company_phone, company_email, company_website, company_logo_url')
      .eq('is_active', true)
      .limit(1);

    let company = null;
    if (fetchError || !companyData || companyData.length === 0) {
      console.warn('⚠️ No company data found in company_contacts, using default company info');
      // Use default company info from companyInfoService fallback
      company = {
        company_name: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
        company_full_name: 'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN',
        company_address: '30 Đường số 5, Phường Bình Phú, TP.HCM',
        company_branch_address: '66 An Dương Vương, Phường An Lạc, TP.HCM',
        company_tax_code: '0311814107',
        company_phone: '(028) 3751 9135',
        company_email: 'nhansu@kienthanhtin.com',
        company_website: 'kienthanhtin.com',
        company_logo_url: '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'
      };
    } else {
      company = companyData[0];
    }

    console.log('📊 Company data to use:', company);

    // 2. Tạo SQL để tạo table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS public.company_info (
        id SERIAL PRIMARY KEY,
        company_name TEXT NOT NULL,
        company_full_name TEXT,
        address TEXT,
        branch_address TEXT,
        tax_code TEXT,
        phone TEXT,
        email TEXT,
        website TEXT,
        logo_url TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;

    // 3. Try to execute SQL via RPC function if available
    try {
      const { error: sqlError } = await supabase.rpc('exec_sql', { sql: createTableSQL });

      if (sqlError) {
        console.warn('⚠️ RPC exec_sql not available, trying direct approach...');
      } else {
        console.log('✅ Table created via RPC');
      }
    } catch (rpcError) {
      console.log('⚠️ RPC approach failed, trying direct insert...');
    }

    // 4. Try to insert data directly (table might exist)
    const kttData = {
      company_name: company.company_name,
      company_full_name: company.company_full_name,
      address: company.company_address,
      branch_address: company.company_branch_address,
      tax_code: company.company_tax_code,
      phone: company.company_phone,
      email: company.company_email,
      website: company.company_website,
      logo_url: company.company_logo_url,
      code: 'KTT',
      doc_prefix: 'KTT-P.NSHC-QT01-F06',
      color_theme: '#000000',
      is_default: true,
      is_active: true
    };

    const tflexData = {
      company_name: 'TFLEX',
      company_full_name: 'T-FLEX ENGINEERING CO. LTD',
      address: '66 An Dương Vương, Phường An Lạc, Quận Bình Tân, TP.HCM',
      branch_address: '66 An Dương Vương, Phường An Lạc, Quận Bình Tân, TP.HCM',
      tax_code: '-',
      phone: '-',
      email: '-',
      website: '-',
      logo_url: '/logo-tflex.png',
      code: 'TFLEX',
      doc_prefix: 'TFX-P.NSHC-QT01-F06',
      color_theme: '#4f46e5',
      is_default: false,
      is_active: true
    };

    const { error: insertError } = await supabase
      .from('company_info')
      .upsert([kttData, tflexData], { onConflict: 'company_name' });

    if (insertError) {
      console.warn('⚠️ Direct insert failed:', insertError.message);

      return {
        success: false,
        needsManualCreation: true,
        sqlToExecute: createTableSQL,
        dataToInsert: [kttData, tflexData],
        error: 'Table chưa tồn tại hoặc lỗi seeding'
      };
    }

    console.log('✅ Company info data (KTT & TFLEX) inserted successfully');

    // 5. Verify table exists and has data
    const { data: verifyData, error: verifyError } = await supabase
      .from('company_info')
      .select('*')
      .eq('is_active', true);

    if (verifyError) {
      throw new Error(`Verification failed: ${verifyError.message}`);
    }

    return {
      success: true,
      tableCreated: true,
      dataInserted: true,
      companyInfo: verifyData?.[0] || null,
      message: 'Company info table created and data migrated successfully'
    };

  } catch (error) {
    console.error('❌ Error creating company_info table:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function verifyCompanyInfoTable() {
  console.log('🔍 Verifying company_info table...');

  try {
    // Check if table exists by trying to query it
    const { data, error } = await supabase
      .from('company_info')
      .select('*')
      .limit(1);

    if (error) {
      if (error.code === '42P01') {
        return {
          success: true,
          exists: false,
          error: 'Table does not exist'
        };
      }
      throw error;
    }

    return {
      success: true,
      exists: true,
      hasData: data && data.length > 0,
      recordCount: data?.length || 0,
      sampleData: data?.[0] || null
    };

  } catch (error) {
    console.error('❌ Error verifying company_info table:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}