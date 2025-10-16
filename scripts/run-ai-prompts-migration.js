import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

console.log('\n' + '='.repeat(70));
console.log('🚀 AI EXTRACTION PROMPTS MIGRATION');
console.log('='.repeat(70) + '\n');
console.log('📍 Supabase URL:', supabaseUrl);
console.log('🔑 Using anon key:', supabaseKey.substring(0, 30) + '...\n');

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTableExists() {
  console.log('🔍 Checking if table already exists...\n');
  
  const { data, error } = await supabase
    .from('ai_extraction_prompts')
    .select('id', { count: 'exact', head: true });
  
  if (error) {
    if (error.code === '42P01' || error.message.includes('does not exist')) {
      console.log('❌ Table does not exist yet. Need to create it.\n');
      return false;
    }
    console.log('⚠️  Error checking table:', error.message, '\n');
    return false;
  }
  
  console.log('✅ Table already exists!\n');
  return true;
}

async function insertDefaultPrompts() {
  console.log('📝 Inserting 8 default prompts...\n');
  
  const prompts = [
    {
      field_name: 'full_name',
      display_name: 'Tên đầy đủ',
      prompt_template: `Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV. 
  Yêu cầu:
  - Phải là tên người thật (không phải tên công ty, chức danh)
  - Định dạng: Họ + Tên đệm + Tên
  - Viết hoa chữ cái đầu mỗi từ
  - Ví dụ: "Nguyễn Văn A", "Trần Thị B", "John Smith"
  
  TUYỆT ĐỐI KHÔNG tự tạo hoặc đoán tên. Trả về CHÍNH XÁC tên trong CV.
  Nếu không tìm thấy, trả về null.`,
      example_input: 'CV có text: "Họ và tên: NGUYỄN VĂN A\\nEmail: nguyen.a@example.com"',
      example_output: 'Nguyễn Văn A',
      field_type: 'string',
      is_required: true,
      priority: 1
    },
    {
      field_name: 'email',
      display_name: 'Email',
      prompt_template: `Trích xuất ĐỊA CHỈ EMAIL của ứng viên từ CV.
  Yêu cầu:
  - Phải có định dạng email hợp lệ (có @ và domain)
  - Ưu tiên email cá nhân, không phải email công ty cũ
  - Chỉ lấy 1 email chính
  - Ví dụ: "nguyen.a@gmail.com", "john.smith@example.com"
  
  TUYỆT ĐỐI KHÔNG tự tạo email. Trả về CHÍNH XÁC email trong CV.
  Nếu không tìm thấy, trả về null.`,
      example_input: 'CV có text: "Email: nguyen.vana@gmail.com\\nPhone: 0901234567"',
      example_output: 'nguyen.vana@gmail.com',
      field_type: 'email',
      is_required: true,
      priority: 2
    },
    {
      field_name: 'phone',
      display_name: 'Số điện thoại',
      prompt_template: `Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV.
  Yêu cầu:
  - Định dạng Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx
  - Loại bỏ ký tự đặc biệt (dấu cách, dấu chấm, dấu gạch ngang)
  - Chỉ lấy 1 số điện thoại chính
  - Ví dụ: "0901234567", "+84901234567"
  
  TUYỆT ĐỐI KHÔNG tự tạo số. Trả về CHÍNH XÁC số trong CV.
  Nếu không tìm thấy, trả về null.`,
      example_input: 'CV có text: "Điện thoại: 090-123-4567\\nEmail: test@example.com"',
      example_output: '0901234567',
      field_type: 'phone',
      is_required: true,
      priority: 3
    },
    {
      field_name: 'experience_years',
      display_name: 'Số năm kinh nghiệm',
      prompt_template: `Trích xuất SỐ NĂM KINH NGHIỆM làm việc của ứng viên.
  Yêu cầu:
  - Tính tổng số năm làm việc từ tất cả công ty
  - Trả về số nguyên (ví dụ: 3, 5, 7)
  - Nếu CV có "2020-2023" + "2023-2025" = 5 năm
  - Nếu không rõ hoặc chưa có kinh nghiệm, trả về 0
  
  Chỉ trả về SỐ, không có text.`,
      example_input: 'CV có text: "Kinh nghiệm:\\n- ABC Corp: 2020-2023 (3 năm)\\n- XYZ Ltd: 2023-2025 (2 năm)"',
      example_output: '5',
      field_type: 'number',
      is_required: false,
      priority: 4
    },
    {
      field_name: 'education',
      display_name: 'Học vấn',
      prompt_template: `Trích xuất TRÌNH ĐỘ HỌC VẤN cao nhất của ứng viên.
  Yêu cầu:
  - Chỉ lấy bằng cấp cao nhất (Đại học, Thạc sĩ, Tiến sĩ...)
  - Bao gồm tên trường nếu có
  - Ví dụ: "Đại học Bách Khoa TPHCM", "Thạc sĩ CNTT - ĐH Quốc Gia"
  
  Trả về CHÍNH XÁC thông tin trong CV.
  Nếu không tìm thấy, trả về null.`,
      example_input: 'CV có text: "Học vấn:\\n- 2015-2019: Đại học Bách Khoa TPHCM - Ngành CNTT"',
      example_output: 'Đại học Bách Khoa TPHCM - Ngành CNTT',
      field_type: 'string',
      is_required: false,
      priority: 5
    },
    {
      field_name: 'salary_expectation',
      display_name: 'Mức lương mong muốn',
      prompt_template: `Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên (VNĐ).
  Yêu cầu:
  - Trả về số tiền (ví dụ: 20000000 = 20 triệu)
  - Nếu có khoảng lương, lấy giá trị cao nhất
  - "15-20 triệu" → trả về 20000000
  - Nếu không có, trả về null
  
  Chỉ trả về SỐ (VNĐ), không có text.`,
      example_input: 'CV có text: "Mức lương mong muốn: 15-20 triệu VNĐ/tháng"',
      example_output: '20000000',
      field_type: 'number',
      is_required: false,
      priority: 6
    },
    {
      field_name: 'location',
      display_name: 'Địa điểm làm việc',
      prompt_template: `Trích xuất ĐỊA ĐIỂM LÀM VIỆC mong muốn hoặc địa chỉ hiện tại.
  Yêu cầu:
  - Ưu tiên lấy thành phố/tỉnh (TP.HCM, Hà Nội, Đà Nẵng...)
  - Nếu có nhiều địa điểm, lấy địa điểm ưu tiên đầu tiên
  - Ví dụ: "TP. Hồ Chí Minh", "Hà Nội"
  
  Trả về tên thành phố/tỉnh.
  Nếu không tìm thấy, trả về null.`,
      example_input: 'CV có text: "Địa chỉ: 123 Nguyễn Huệ, Quận 1, TP.HCM\\nMong muốn: Làm việc tại TP.HCM hoặc Hà Nội"',
      example_output: 'TP. Hồ Chí Minh',
      field_type: 'string',
      is_required: false,
      priority: 7
    },
    {
      field_name: 'career_objectives',
      display_name: 'Mục tiêu nghề nghiệp',
      prompt_template: `Trích xuất MỤC TIÊU NGHỀ NGHIỆP hoặc tóm tắt về ứng viên.
  Yêu cầu:
  - Tóm tắt ngắn gọn mục tiêu, định hướng phát triển
  - Tối đa 200 từ
  - Bao gồm: vị trí mong muốn, kỹ năng chính, điểm mạnh
  
  Trả về đoạn text summary.
  Nếu không tìm thấy, trả về null.`,
      example_input: 'CV có text: "Mục tiêu: Trở thành Senior Backend Developer, chuyên sâu về microservices và cloud architecture..."',
      example_output: 'Trở thành Senior Backend Developer với 5 năm kinh nghiệm, chuyên sâu microservices, Node.js, AWS',
      field_type: 'string',
      is_required: false,
      priority: 8
    }
  ];
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const prompt of prompts) {
    const { data, error } = await supabase
      .from('ai_extraction_prompts')
      .insert([prompt])
      .select();
    
    if (error) {
      console.log(`❌ Failed to insert ${prompt.display_name}:`, error.message);
      errorCount++;
    } else {
      console.log(`✅ Inserted: ${prompt.display_name}`);
      successCount++;
    }
  }
  
  console.log(`\n📊 Results: ${successCount} successful, ${errorCount} failed\n`);
  return successCount === 8;
}

async function verifyData() {
  console.log('🔍 Verifying inserted data...\n');
  
  const { data: rows, error, count } = await supabase
    .from('ai_extraction_prompts')
    .select('*', { count: 'exact' })
    .order('priority');
  
  if (error) {
    console.error('❌ Verification failed:', error.message, '\n');
    return false;
  }
  
  console.log(`📊 Total rows in database: ${count}\n`);
  
  if (count === 8) {
    console.log('✅ All 8 prompts verified! 🎉\n');
    console.log('📋 Prompts in database:\n');
    rows.forEach((row, idx) => {
      console.log(`  ${idx + 1}. ${row.display_name} (${row.field_name})`);
      console.log(`     - Type: ${row.field_type}, Required: ${row.is_required}, Active: ${row.is_active}`);
      console.log(`     - Priority: ${row.priority}\n`);
    });
    return true;
  } else {
    console.log(`⚠️  Expected 8 rows but got ${count}\n`);
    return false;
  }
}

async function main() {
  try {
    // Step 1: Check if table exists
    const tableExists = await checkTableExists();
    
    if (!tableExists) {
      console.log('⚠️  WARNING: Table does not exist!');
      console.log('📝 You need to run the SQL migration manually in Supabase Dashboard:\n');
      console.log('   1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/editor');
      console.log('   2. Click "SQL Editor" in left menu');
      console.log('   3. Copy content from: database/migrations/create-ai-prompts-config.sql');
      console.log('   4. Paste and click RUN\n');
      console.log('After running SQL, you can run this script again to insert data.\n');
      process.exit(1);
    }
    
    // Step 2: Check if data already exists
    const { data: existingRows, error: checkError, count } = await supabase
      .from('ai_extraction_prompts')
      .select('id', { count: 'exact', head: true });
    
    if (checkError) {
      console.error('❌ Error checking existing data:', checkError.message, '\n');
    } else if (count > 0) {
      console.log(`⚠️  Table already has ${count} rows. Skipping insert.\n`);
      await verifyData();
      console.log('\n' + '='.repeat(70));
      console.log('🎉 MIGRATION ALREADY COMPLETED!');
      console.log('='.repeat(70) + '\n');
      return;
    }
    
    // Step 3: Insert prompts
    const inserted = await insertDefaultPrompts();
    
    if (!inserted) {
      console.error('❌ Failed to insert all prompts\n');
      process.exit(1);
    }
    
    // Step 4: Verify
    const verified = await verifyData();
    
    if (verified) {
      console.log('='.repeat(70));
      console.log('🎉 MIGRATION COMPLETED SUCCESSFULLY!');
      console.log('='.repeat(70));
      console.log('\n✅ You can now:');
      console.log('   1. Go to System Admin → AI Tab → "Quản lý Prompts"');
      console.log('   2. Test CV import with AI mode ON');
      console.log('   3. Check console logs for "🤖 AI Prompt-Based Extracted Data"\n');
    } else {
      console.error('❌ Verification failed\n');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('Stack:', error.stack, '\n');
    process.exit(1);
  }
}

// Run
main();
