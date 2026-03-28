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
      .select('*')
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
        company_logo_url: '/logo-ktt-do.png'
      };
    } else {
      // Map company_contacts fields to our expected format
      const raw = companyData[0] as any;
      company = {
        company_name: raw.company_name || raw.name,
        company_full_name: raw.company_full_name || raw.full_name,
        company_address: raw.company_address || raw.address,
        company_branch_address: raw.company_branch_address || raw.branch_address,
        company_tax_code: raw.company_tax_code || raw.tax_code,
        company_phone: raw.company_phone || raw.phone,
        company_email: raw.company_email || raw.email,
        company_website: raw.company_website || raw.website,
        company_logo_url: raw.company_logo_url || raw.logo_url
      };
    }

    console.log('📊 Company data to use:', company);

    // 2. Tạo SQL để tạo table và đảm bảo các column mới tồn tại
    const createTableSQL = `
      -- Create the table if it doesn't exist
      CREATE TABLE IF NOT EXISTS public.company_info (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        company_name TEXT NOT NULL,
        company_full_name TEXT,
        company_address TEXT,
        company_phone TEXT,
        company_email TEXT,
        company_tax_code TEXT,
        company_website TEXT,
        company_logo_url TEXT,
        hr_manager_name TEXT,
        hr_manager_title TEXT,
        hr_manager_phone TEXT,
        hr_manager_email TEXT,
        is_active BOOLEAN DEFAULT true,
        is_default BOOLEAN DEFAULT false,
        code TEXT UNIQUE,
        doc_prefix TEXT,
        color_theme TEXT DEFAULT '#1d4ed8',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );

      -- Add missing columns if table already exists
      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='company_info' AND column_name='code') THEN
          ALTER TABLE public.company_info ADD COLUMN code TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='company_info' AND column_name='doc_prefix') THEN
          ALTER TABLE public.company_info ADD COLUMN doc_prefix TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='company_info' AND column_name='color_theme') THEN
          ALTER TABLE public.company_info ADD COLUMN color_theme TEXT DEFAULT '#1d4ed8';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='company_info' AND column_name='is_default') THEN
          ALTER TABLE public.company_info ADD COLUMN is_default BOOLEAN DEFAULT false;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='company_info' AND column_name='company_full_name') THEN
          ALTER TABLE public.company_info ADD COLUMN company_full_name TEXT;
        END IF;
      END $$;

      -- Ensure code is unique if it exists
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'company_info_code_key') THEN
          ALTER TABLE public.company_info ADD CONSTRAINT company_info_code_key UNIQUE (code);
        END IF;
      EXCEPTION WHEN others THEN NULL;
      END $$;

      -- Enable RLS
      ALTER TABLE public.company_info ENABLE ROW LEVEL SECURITY;

      -- Create Policy for public read access
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow public read access to company_info') THEN
          CREATE POLICY "Allow public read access to company_info" 
            ON public.company_info FOR SELECT 
            TO anon, authenticated 
            USING (true);
        END IF;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `;

    // 3. Execute SQL via RPC function 'exec_sql' or 'exec_sql_query'
    try {
      console.log('🚀 Executing SQL migration...');
      let { error: sqlError } = await supabase.rpc('exec_sql', { sql: createTableSQL });
      
      if (sqlError && (sqlError.message?.includes('not found') || sqlError.code === 'PGRST100' || sqlError.message?.includes('404'))) {
        console.error('❌ RPC exec_sql is missing on this project.');
        return {
          success: false,
          error: 'Cần cài đặt hàm SQL rpc "exec_sql" trong Supabase SQL Editor trước khi sử dụng tính năng này.'
        };
      }
      
      if (sqlError && sqlError.hint?.includes('sql_query')) {
        console.log('🔄 Retrying exec_sql with sql_query parameter...');
        const retry = await supabase.rpc('exec_sql', { sql_query: createTableSQL });
        sqlError = retry.error;
      }

      if (sqlError) {
        console.warn('⚠️ exec_sql failed, attempting manual seeding anyway:', sqlError.message);
      } else {
        console.log('✅ Table structure updated successfully via RPC');
      }
    } catch (rpcError) {
      console.error('❌ RPC call failed:', rpcError);
    }

    // 4. Try to insert/upsert data directly
    const kttData = {
      company_name: company.company_name,
      company_full_name: company.company_full_name || 'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN',
      company_address: company.company_address || '30 Đường số 5, Phường Bình Phú, TP.HCM',
      company_tax_code: company.company_tax_code || '0311814107',
      company_phone: company.company_phone || '(028) 3751 9135',
      company_email: company.company_email || 'nhansu@kienthanhtin.com',
      company_website: company.company_website || 'kienthanhtin.com',
      company_logo_url: company.company_logo_url || '/logo-ktt-do.png',
      code: 'KTT',
      doc_prefix: 'KTT-P.NSHC-QT01-F06',
      color_theme: '#000000',
      is_default: true,
      is_active: true
    };

    const tflexData = {
      company_name: 'TFLEX',
      company_full_name: 'T-FLEX ENGINEERING CO. LTD',
      company_address: '66 An Dương Vương, Phường An Lạc, Quận Bình Tân, TP.HCM',
      company_tax_code: '-',
      company_phone: '-',
      company_email: '-',
      company_website: '-',
      company_logo_url: '/logo-tflex.png',
      code: 'TFLEX',
      doc_prefix: 'TFX-P.NSHC-QT01-F06',
      color_theme: '#4f46e5',
      is_default: false,
      is_active: true
    };

    console.log('🌱 Seeding company data:', [kttData.code, tflexData.code]);
    const { error: insertError } = await supabase
      .from('company_info')
      .upsert([kttData, tflexData], { onConflict: 'code' });

    if (insertError) {
      console.warn('⚠️ Upsert by code failed, trying by company_name:', insertError.message);
      const { error: retryError } = await supabase
        .from('company_info')
        .upsert([kttData, tflexData], { onConflict: 'company_name' });
      
      if (retryError) {
        console.error('❌ Seeding failed completely:', retryError.message);
        return {
          success: false,
          error: 'Không thể thêm dữ liệu mẫu'
        };
      }
    }

    console.log('✅ Company info data (KTT & TFLEX) inserted successfully');

    // 5. Verify table exists and has data
    const { data: verifyData, error: verifyError } = await supabase
      .from('company_info')
      .select('*')
      .order('is_default', { ascending: false });

    if (verifyError) {
      console.error('❌ Verification failed:', verifyError.message);
    }

    return {
      success: true,
      message: 'Đã khởi tạo dữ liệu mẫu thành công cho KTT và TFLEX',
      count: verifyData?.length || 0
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