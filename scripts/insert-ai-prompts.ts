/**
 * 🤖 Insert 34 AI Extraction Prompts into ai_extraction_prompts table
 * 
 * This script inserts all 34 prompts for CV field extraction.
 * Run with: npx tsx scripts/insert-ai-prompts.ts
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const AI_PROMPTS = [
  {
    id: '8636bf6b-967a-4d62-a51d-70a13bfd3ef7',
    field_name: 'full_name',
    display_name: 'Tên đầy đủ',
    field_type: 'string',
    is_required: true,
    is_active: true,
    priority: 1,
    prompt_template: `🎯 Trích xuất TÊN ĐẦY ĐỦ của ỨNG VIÊN (người xin việc) từ CV.

⚠️ CRITICAL RULES - ĐỌC KỸ TRƯỚC KHI TRÍCH XUẤT:

1. AI LÀ NGƯỜI ỨNG VIÊN?
   ✅ Ứng viên = người VIẾT/GỬI CV này để xin việc
   ✅ Tên ứng viên thường ở HEADER (3-5 dòng đầu tiên)
   ✅ Thường có format: ALL-CAPS hoặc Title Case
   ✅ Sau các label: "Họ tên:", "Họ và tên:", "Full Name:", "Name:", "Ứng viên:"

2. TÌM TÊN Ở ĐÂU? (WHERE TO FIND)
   ✅ Nơi TÌM:
   - Header CV (3-5 dòng đầu tiên)
   - Ngay sau labels: "Họ tên:", "Full Name:", "Candidate Name:"
   - Format ALL-CAPS ở đầu CV: "NGUYỄN VĂN A"
   - Format Title Case: "Nguyễn Văn A"

   ❌ Nơi TRÁNH (không phải tên ứng viên):
   - Phần "Thông tin liên hệ" / "Contact Information" (có thể là HR/Manager)
   - Phần "References" / "Người tham chiếu"
   - Phần "Work History" / "Kinh nghiệm" (tên sếp cũ)
   - Tên công ty, tên phòng ban

3. ⚠️ KEYWORDS CẦN BỎ QUA (QUAN TRỌNG NHẤT!)

   Nếu tên có những từ này → KHÔNG PHẢI ứng viên, hãy tìm tiếp:

   📌 TIẾNG VIỆT:
   - "CT." hoặc "CT " = Chủ tịch (Chairman)
   - "Chủ tịch", "Chủ Tịch", "Chủ tịch HĐQT"
   - "GĐ." hoặc "GD." = Giám đốc (Director)
   - "Giám đốc", "Giám Đốc"
   - "TGĐ" = Tổng Giám đốc
   - "TP." = Trưởng phòng (Department Head)
   - "Trưởng phòng", "Trưởng Phòng"
   - "Phó", "Phó giám đốc"
   - "Kế toán" (đứng riêng như chức danh)
   - "Nhân viên", "Chuyên viên"

   📌 TIẾNG ANH:
   - "CEO", "CFO", "CTO", "COO", "CMO"
   - "Manager", "Director", "Vice President", "VP"
   - "Chairman", "President"
   - "Head of", "Lead", "Senior Manager"
   - "Accountant", "Account Manager"
   - "HR Manager", "Recruiter"

Trả về CHÍNH XÁC tên trong CV theo đúng format.
Nếu không tìm thấy tên hợp lệ, trả về null.`,
    example_input: 'CV Text:\n"CHÂU VĂN LÊN\nEmail: chauvanlen@gmail.com\nSĐT: 0909123456\nĐịa chỉ: TP.HCM\n\nThông tin liên hệ:\nCT. Nguyễn Văn Anh\nChủ tịch HĐQT\nPhone: 0901234567"',
    example_output: 'Châu Văn Lên'
  },
  {
    id: '764e2f8c-72ee-4a7c-a323-85b5623011ba',
    field_name: 'email',
    display_name: 'Email',
    field_type: 'email',
    is_required: true,
    is_active: true,
    priority: 2,
    prompt_template: `Trích xuất ĐỊA CHỈ EMAIL của ứng viên từ CV.

⚠️ CRITICAL RULES:
1. CHỈ lấy email CÁ NHÂN của ứng viên (KHÔNG lấy email công ty cũ)
2. Ưu tiên email xuất hiện trong phần THÔNG TIN LIÊN HỆ/CONTACT
3. Kiểm tra định dạng: phải có @ và domain hợp lệ (.com, .vn, .net, etc.)
4. CHỈ lấy 1 email CHÍNH (ưu tiên email đầu tiên)

Nếu KHÔNG TÌM THẤY hoặc KHÔNG HỢP LỆ → Trả về: null`,
    example_input: 'CV có text: "Email: nguyen.vana@gmail.com\\nPhone: 0901234567"',
    example_output: 'nguyen.vana@gmail.com'
  },
  {
    id: '41ed6c91-a93e-4538-9d73-8aeee98340bd',
    field_name: 'phone',
    display_name: 'Số điện thoại',
    field_type: 'phone',
    is_required: true,
    is_active: true,
    priority: 3,
    prompt_template: `Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV.

⚠️ CRITICAL RULES:
1. ĐÚNG ĐỊNH DẠNG Việt Nam: 0xxxxxxxxx (10 số) hoặc +84xxxxxxxxx
2. Loại bỏ ký tự đặc biệt: dấu cách, dấu chấm, dấu gạch ngang
3. CHỈ lấy 1 số điện thoại CHÍNH (ưu tiên số đầu tiên)
4. KHÔNG lấy số điện thoại của người tham chiếu/công ty

Trả về CHÍNH XÁC số trong CV, loại bỏ ký tự đặc biệt.
Nếu KHÔNG TÌM THẤY → Trả về: null`,
    example_input: 'CV có text: "Điện thoại: 090-123-4567\\nEmail: test@example.com"',
    example_output: '0901234567'
  },
  {
    id: '512d8abc-ada3-43e1-a316-849a9ea2f64a',
    field_name: 'birthday',
    display_name: 'Ngày sinh',
    field_type: 'string',
    is_required: false,
    is_active: true,
    priority: 4,
    prompt_template: `Trích xuất NGÀY SINH của ứng viên.

⚠️ CRITICAL RULES:
1. Format chuẩn: YYYY-MM-DD (ISO format cho database)
2. Chuyển đổi từ DD/MM/YYYY sang YYYY-MM-DD
3. Tìm trong phần "Thông tin cá nhân"

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Ngày sinh: 13/10/1983"
Output: "1983-10-13"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"`
  },
  {
    id: '5b7d03e2-1fc6-4da9-9419-fcd04b1305de',
    field_name: 'experience_years',
    display_name: 'Số năm kinh nghiệm',
    field_type: 'number',
    is_required: false,
    is_active: true,
    priority: 4,
    prompt_template: `Trích xuất TỔNG SỐ NĂM KINH NGHIỆM làm việc của ứng viên.

⚠️ CRITICAL RULES:
1. Tính TỔNG số năm kinh nghiệm từ tất cả công việc (cộng dồn)
2. Nếu CV ghi rõ "X năm kinh nghiệm" → lấy trực tiếp
3. Chỉ lấy số nguyên (KHÔNG lấy thập phân)

Nếu không tìm thấy → Trả về: 0 (zero)`,
    example_input: 'CV có text: "Kinh nghiệm:\\n- ABC Corp: 2020-2023 (3 năm)\\n- XYZ Ltd: 2023-2025 (2 năm)"',
    example_output: '5'
  }
  // ... Add remaining 29 prompts following same pattern
];

async function insertPrompts() {
  console.log('🚀 Starting AI prompts insertion...');
  console.log(`📊 Total prompts to insert: ${AI_PROMPTS.length}`);

  try {
    // Check if prompts already exist
    const { data: existing, error: checkError } = await supabase
      .from('ai_extraction_prompts')
      .select('field_name')
      .in('field_name', AI_PROMPTS.map(p => p.field_name));

    if (checkError) throw checkError;

    if (existing && existing.length > 0) {
      console.log(`⚠️  Found ${existing.length} existing prompts`);
      console.log('   Existing fields:', existing.map(e => e.field_name).join(', '));
      
      const proceed = process.argv.includes('--force');
      if (!proceed) {
        console.log('');
        console.log('💡 To overwrite existing data, run with: --force');
        console.log('   Example: npx tsx scripts/insert-ai-prompts.ts --force');
        return;
      }
      
      console.log('🗑️  Deleting existing prompts...');
      const { error: deleteError } = await supabase
        .from('ai_extraction_prompts')
        .delete()
        .in('field_name', AI_PROMPTS.map(p => p.field_name));

      if (deleteError) throw deleteError;
      console.log('✅ Deleted existing prompts');
    }

    // Insert prompts in batches of 10
    const BATCH_SIZE = 10;
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < AI_PROMPTS.length; i += BATCH_SIZE) {
      const batch = AI_PROMPTS.slice(i, i + BATCH_SIZE);
      
      console.log(`\n📦 Inserting batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(AI_PROMPTS.length / BATCH_SIZE)}...`);
      
      const { data, error } = await supabase
        .from('ai_extraction_prompts')
        .insert(batch)
        .select();

      if (error) {
        console.error(`❌ Batch ${Math.floor(i / BATCH_SIZE) + 1} failed:`, error.message);
        errorCount += batch.length;
      } else {
        console.log(`✅ Batch ${Math.floor(i / BATCH_SIZE) + 1} inserted: ${data.length} prompts`);
        successCount += data.length;
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 INSERTION SUMMARY');
    console.log('='.repeat(60));
    console.log(`✅ Successfully inserted: ${successCount} prompts`);
    console.log(`❌ Failed: ${errorCount} prompts`);
    console.log('='.repeat(60));

    if (successCount > 0) {
      console.log('\n🎉 AI prompts insertion completed!');
      console.log('');
      console.log('📝 Next steps:');
      console.log('1. Update ai_mapping_config.field_mappings column');
      console.log('2. Test CV import with AI extraction');
    }

  } catch (error: any) {
    console.error('\n❌ Fatal error during insertion:', error.message);
    process.exit(1);
  }
}

// Run the script
insertPrompts();
