/**
 * Insert sample assets into basic_assets table
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

const sampleAssets = [
  {
    asset_code: 'LAPTOP-001',
    asset_name: 'MacBook Pro 16" M3 Max',
    description: 'Laptop cho nhân viên phát triển phần mềm',
    category: 'COMPUTER',
    department: 'IT',
    location: 'Tầng 3 - Phòng IT',
    status: 'ACTIVE',
    condition: 'EXCELLENT',
    manufacturer: 'Apple',
    model: 'MacBook Pro 16"',
    serial_number: 'MBP16001',
    purchase_price: 85000000,
    purchase_date: '2024-01-15',
    assigned_to: 'Nguyễn Văn A',
    notes: 'Laptop chính cho senior developer'
  },
  {
    asset_code: 'LAPTOP-002',
    asset_name: 'Dell Latitude 7420',
    description: 'Laptop cho nhân viên IT support',
    category: 'COMPUTER',
    department: 'IT',
    location: 'Tầng 3 - Phòng IT',
    status: 'ACTIVE',
    condition: 'GOOD',
    manufacturer: 'Dell',
    model: 'Latitude 7420',
    serial_number: 'DL7420001',
    purchase_price: 25000000,
    purchase_date: '2024-02-10',
    assigned_to: 'Trần Thị B',
    notes: 'Laptop cho IT support team'
  },
  {
    asset_code: 'PRINTER-001',
    asset_name: 'HP LaserJet Pro M404n',
    description: 'Máy in văn phòng chính',
    category: 'PRINTER',
    department: 'ADMIN',
    location: 'Tầng 2 - Phòng hành chính',
    status: 'ACTIVE',
    condition: 'EXCELLENT',
    manufacturer: 'HP',
    model: 'LaserJet Pro M404n',
    serial_number: 'HP404001',
    purchase_price: 8500000,
    purchase_date: '2024-02-20',
    notes: 'Máy in chất lượng cao, tốc độ 40 trang/phút'
  },
  {
    asset_code: 'SERVER-001',
    asset_name: 'Dell PowerEdge R740',
    description: 'Server chính cho ứng dụng web',
    category: 'SERVER',
    department: 'IT',
    location: 'Phòng server - Tầng 1',
    status: 'ACTIVE',
    condition: 'EXCELLENT',
    manufacturer: 'Dell',
    model: 'PowerEdge R740',
    serial_number: 'SVR001',
    purchase_price: 120000000,
    purchase_date: '2023-12-01',
    notes: 'Production server - Critical'
  },
  {
    asset_code: 'MOBILE-001',
    asset_name: 'iPhone 15 Pro Max',
    description: 'Điện thoại công ty cho giám đốc',
    category: 'MOBILE',
    department: 'ADMIN',
    location: 'Văn phòng giám đốc',
    status: 'ACTIVE',
    condition: 'EXCELLENT',
    manufacturer: 'Apple',
    model: 'iPhone 15 Pro Max',
    serial_number: 'IP15PM001',
    purchase_price: 35000000,
    purchase_date: '2024-03-01',
    assigned_to: 'Giám đốc',
    notes: 'Điện thoại công ty cho ban giám đốc'
  },
  {
    asset_code: 'CAMERA-001',
    asset_name: 'Camera an ninh Hikvision 4K',
    description: 'Camera giám sát cổng chính',
    category: 'CAMERA',
    department: 'ADMIN',
    location: 'Cổng chính',
    status: 'ACTIVE',
    condition: 'GOOD',
    manufacturer: 'Hikvision',
    model: 'DS-2CD2385G1',
    serial_number: 'CAM001',
    purchase_price: 4500000,
    purchase_date: '2023-11-15',
    notes: 'Camera giám sát 24/7'
  },
  {
    asset_code: 'MEETING-001',
    asset_name: 'Máy chiếu BenQ MH535A',
    description: 'Máy chiếu phòng họp lớn',
    category: 'MEETING_EQUIPMENT',
    department: 'ADMIN',
    location: 'Phòng họp tầng 2',
    status: 'ACTIVE',
    condition: 'GOOD',
    manufacturer: 'BenQ',
    model: 'MH535A',
    serial_number: 'PROJ001',
    purchase_price: 12000000,
    purchase_date: '2024-01-05',
    notes: 'Máy chiếu full HD cho phòng họp chính'
  },
  {
    asset_code: 'SIM-001',
    asset_name: 'SIM Viettel 4G Unlimited',
    description: 'SIM 4G cho hotspot văn phòng',
    category: 'SIM_CARD',
    department: 'IT',
    location: 'Tầng 3 - IT',
    status: 'ACTIVE',
    condition: 'NEW',
    carrier: 'Viettel',
    phone_number: '0901234567',
    purchase_price: 0,
    purchase_date: '2024-04-01',
    notes: 'SIM backup cho mạng dự phòng'
  },
  {
    asset_code: 'LAPTOP-003',
    asset_name: 'HP EliteBook 840 G8',
    description: 'Laptop cho HR manager',
    category: 'COMPUTER',
    department: 'HR',
    location: 'Tầng 2 - Phòng HR',
    status: 'MAINTENANCE',
    condition: 'FAIR',
    manufacturer: 'HP',
    model: 'EliteBook 840 G8',
    serial_number: 'HP840G8001',
    purchase_price: 28000000,
    purchase_date: '2023-08-20',
    assigned_to: 'HR Manager',
    notes: 'Đang bảo trì - thay màn hình'
  },
  {
    asset_code: 'PRINTER-002',
    asset_name: 'Canon imageCLASS MF445dw',
    description: 'Máy in đa chức năng cho IT',
    category: 'PRINTER',
    department: 'IT',
    location: 'Tầng 3 - Phòng IT',
    status: 'ACTIVE',
    condition: 'GOOD',
    manufacturer: 'Canon',
    model: 'imageCLASS MF445dw',
    serial_number: 'CANON445001',
    purchase_price: 9500000,
    purchase_date: '2024-03-15',
    notes: 'Máy in, scan, copy, fax'
  }
];

async function insertSampleAssets() {
  console.log('📦 Inserting sample assets into basic_assets table...\n');

  try {
    // Check if assets already exist
    const { data: existingAssets, error: checkError } = await supabase
      .from('basic_assets')
      .select('asset_code')
      .in('asset_code', sampleAssets.map(a => a.asset_code));

    if (checkError) {
      throw checkError;
    }

    const existingCodes = new Set(existingAssets?.map(a => a.asset_code) || []);
    const assetsToInsert = sampleAssets.filter(a => !existingCodes.has(a.asset_code));

    if (assetsToInsert.length === 0) {
      console.log('ℹ️  All sample assets already exist in database');
      return;
    }

    console.log(`📥 Inserting ${assetsToInsert.length} new assets...`);

    const { data, error } = await supabase
      .from('basic_assets')
      .insert(assetsToInsert)
      .select('id, asset_code, asset_name');

    if (error) {
      throw error;
    }

    console.log(`\n✅ Successfully inserted ${data?.length || 0} assets:\n`);
    data?.forEach((asset, index) => {
      console.log(`${index + 1}. ${asset.asset_name} (${asset.asset_code})`);
    });

    // Display summary
    console.log('\n📊 Summary:');
    console.log(`   - Total sample assets: ${sampleAssets.length}`);
    console.log(`   - Already existed: ${existingCodes.size}`);
    console.log(`   - Newly inserted: ${data?.length || 0}`);

  } catch (error) {
    console.error('\n❌ Error inserting sample assets:', error);
    console.error('\nError details:', {
      message: error.message,
      code: error.code,
      hint: error.hint
    });
    throw error;
  }
}

// Run insertion
insertSampleAssets()
  .then(() => {
    console.log('\n🎉 Sample assets insertion completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Failed to insert sample assets');
    process.exit(1);
  });
