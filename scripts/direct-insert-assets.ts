/**
 * Insert sample assets using direct SQL INSERT via exec_sql RPC
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

const insertSQL = `
-- Insert sample assets directly
INSERT INTO public.basic_assets (
  asset_code, asset_name, description, category, department,
  location, status, condition, manufacturer, model, serial_number,
  purchase_price, purchase_date, assigned_to, notes
) VALUES
  ('LAPTOP-001', 'MacBook Pro 16" M3 Max', 'Laptop cho nhân viên phát triển phần mềm', 'COMPUTER', 'IT',
   'Tầng 3 - Phòng IT', 'ACTIVE', 'EXCELLENT', 'Apple', 'MacBook Pro 16"', 'MBP16001',
   85000000, '2024-01-15', 'Nguyễn Văn A', 'Laptop chính cho senior developer'),

  ('LAPTOP-002', 'Dell Latitude 7420', 'Laptop cho nhân viên IT support', 'COMPUTER', 'IT',
   'Tầng 3 - Phòng IT', 'ACTIVE', 'GOOD', 'Dell', 'Latitude 7420', 'DL7420001',
   25000000, '2024-02-10', 'Trần Thị B', 'Laptop cho IT support team'),

  ('PRINTER-001', 'HP LaserJet Pro M404n', 'Máy in văn phòng chính', 'PRINTER', 'ADMIN',
   'Tầng 2 - Phòng hành chính', 'ACTIVE', 'EXCELLENT', 'HP', 'LaserJet Pro M404n', 'HP404001',
   8500000, '2024-02-20', NULL, 'Máy in chất lượng cao, tốc độ 40 trang/phút'),

  ('SERVER-001', 'Dell PowerEdge R740', 'Server chính cho ứng dụng web', 'SERVER', 'IT',
   'Phòng server - Tầng 1', 'ACTIVE', 'EXCELLENT', 'Dell', 'PowerEdge R740', 'SVR001',
   120000000, '2023-12-01', NULL, 'Production server - Critical'),

  ('MOBILE-001', 'iPhone 15 Pro Max', 'Điện thoại công ty cho giám đốc', 'MOBILE', 'ADMIN',
   'Văn phòng giám đốc', 'ACTIVE', 'EXCELLENT', 'Apple', 'iPhone 15 Pro Max', 'IP15PM001',
   35000000, '2024-03-01', 'Giám đốc', 'Điện thoại công ty cho ban giám đốc'),

  ('CAMERA-001', 'Camera an ninh Hikvision 4K', 'Camera giám sát cổng chính', 'CAMERA', 'ADMIN',
   'Cổng chính', 'ACTIVE', 'GOOD', 'Hikvision', 'DS-2CD2385G1', 'CAM001',
   4500000, '2023-11-15', NULL, 'Camera giám sát 24/7'),

  ('MEETING-001', 'Máy chiếu BenQ MH535A', 'Máy chiếu phòng họp lớn', 'MEETING_EQUIPMENT', 'ADMIN',
   'Phòng họp tầng 2', 'ACTIVE', 'GOOD', 'BenQ', 'MH535A', 'PROJ001',
   12000000, '2024-01-05', NULL, 'Máy chiếu full HD cho phòng họp chính'),

  ('SIM-001', 'SIM Viettel 4G Unlimited', 'SIM 4G cho hotspot văn phòng', 'SIM_CARD', 'IT',
   'Tầng 3 - IT', 'ACTIVE', 'NEW', NULL, NULL, '0901234567',
   0, '2024-04-01', NULL, 'SIM backup cho mạng dự phòng'),

  ('LAPTOP-003', 'HP EliteBook 840 G8', 'Laptop cho HR manager', 'COMPUTER', 'HR',
   'Tầng 2 - Phòng HR', 'MAINTENANCE', 'FAIR', 'HP', 'EliteBook 840 G8', 'HP840G8001',
   28000000, '2023-08-20', 'HR Manager', 'Đang bảo trì - thay màn hình'),

  ('PRINTER-002', 'Canon imageCLASS MF445dw', 'Máy in đa chức năng cho IT', 'PRINTER', 'IT',
   'Tầng 3 - Phòng IT', 'ACTIVE', 'GOOD', 'Canon', 'imageCLASS MF445dw', 'CANON445001',
   9500000, '2024-03-15', NULL, 'Máy in, scan, copy, fax')
ON CONFLICT (asset_code) DO NOTHING;
`;

async function directInsertAssets() {
  console.log('📦 Inserting sample assets via direct SQL...\n');

  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: insertSQL
    });

    if (error) {
      console.error('❌ Failed to insert via exec_sql:', error.message);
      console.log('\n📋 Please manually run this SQL in Supabase Dashboard:\n');
      console.log(insertSQL);
      throw error;
    }

    console.log('✅ Sample assets inserted successfully via SQL!');

    // Verify insertion
    const { data: assets, error: selectError } = await supabase
      .from('basic_assets')
      .select('asset_code, asset_name, category, status')
      .order('created_at', { ascending: false })
      .limit(10);

    if (selectError) {
      console.error('⚠️  Could not verify inserted assets:', selectError.message);
    } else {
      console.log(`\n📊 Current assets in database (${assets?.length || 0} found):`);
      assets?.forEach((asset, index) => {
        console.log(`${index + 1}. ${asset.asset_name} (${asset.asset_code}) - ${asset.category} - ${asset.status}`);
      });
    }

  } catch (error) {
    console.error('\n❌ Error:', error);
    throw error;
  }
}

// Run
directInsertAssets()
  .then(() => {
    console.log('\n🎉 Insertion completed!');
    process.exit(0);
  })
  .catch(() => {
    process.exit(1);
  });
