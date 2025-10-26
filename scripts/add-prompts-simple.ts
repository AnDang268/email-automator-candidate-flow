/**
 * Simple script to add missing AI extraction prompts
 * Run: npx tsx scripts/add-prompts-simple.ts
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const newPrompts = [
  {
    field_name: 'skills',
    display_name: 'Kỹ năng',
    field_type: 'array',
    is_required: false,
    priority: 9,
    prompt_template: `Trích xuất TẤT CẢ KỸ NĂNG của ứng viên từ CV.

QUAN TRỌNG:
- Kỹ năng bao gồm: Technical skills, Soft skills, Languages, Certifications
- Trả về dạng ARRAY: ["skill1", "skill2", "skill3"]
- Mỗi skill là 1 string ngắn gọn (2-5 từ)
- KHÔNG trả về mô tả dài, chỉ tên kỹ năng

VÍ DỤ OUTPUT:
["Excel", "Word", "Kế toán", "Thuế", "Tiếng Anh giao tiếp", "Quản lý nhân sự"]

Nếu KHÔNG TÌM THẤY → Trả về: []`
  },
  {
    field_name: 'salary_expectation',
    display_name: 'Mức lương mong muốn',
    field_type: 'number',
    is_required: false,
    priority: 10,
    prompt_template: `Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên (số tiền VNĐ/tháng).

QUAN TRỌNG:
- Tìm các từ khóa: "mức lương", "lương mong muốn", "expected salary", "salary expectation"
- Chỉ lấy SỐ (VD: 15000000, 20000000)
- Nếu có "triệu" → nhân với 1,000,000 (VD: "15 triệu" = 15000000)
- Nếu không rõ → trả về 0

VÍ DỤ:
- Input: "Mức lương mong muốn: 15 triệu"
- Output: 15000000

Nếu KHÔNG TÌM THẤY → Trả về: 0`
  },
  {
    field_name: 'location',
    display_name: 'Địa điểm làm việc mong muốn',
    field_type: 'string',
    is_required: false,
    priority: 11,
    prompt_template: `Trích xuất ĐỊA ĐIỂM LÀM VIỆC MONG MUỐN của ứng viên.

QUAN TRỌNG:
- Tìm các từ khóa: "nơi làm việc", "địa điểm", "location", "khu vực"
- Format: "Quận/Huyện, Thành phố" hoặc "Thành phố"
- Ưu tiên địa điểm trong phần "Thông tin cá nhân", KHÔNG lấy từ phần kinh nghiệm

VÍ DỤ OUTPUT:
- "Quận 1, Tp.HCM"
- "Hà Nội"
- "Tất cả các quận Tp.HCM"

Nếu KHÔNG TÌM THẤY → Trả về: ""`
  },
  {
    field_name: 'career_objectives',
    display_name: 'Mục tiêu nghề nghiệp',
    field_type: 'string',
    is_required: false,
    priority: 12,
    prompt_template: `Trích xuất MỤC TIÊU NGHỀ NGHIỆP / TÓM TẮT BẢN THÂN của ứng viên.

QUAN TRỌNG:
- Tìm phần: "Mục tiêu", "Objective", "Career Goal", "Summary", "Tóm tắt"
- Lấy 2-3 câu TÓM TẮT (không quá 200 từ)
- KHÔNG lấy toàn bộ CV

VÍ DỤ OUTPUT:
"Tìm kiếm vị trí Kế toán trưởng tại công ty ổn định, có cơ hội phát triển lâu dài. Hơn 15 năm kinh nghiệm trong lĩnh vực kế toán, tài chính."

Nếu KHÔNG TÌM THẤY → Trả về: ""`
  },
  {
    field_name: 'linkedin_url',
    display_name: 'LinkedIn URL',
    field_type: 'string',
    is_required: false,
    priority: 13,
    prompt_template: `Trích xuất LINKEDIN URL của ứng viên.

QUAN TRỌNG:
- Tìm link có chứa "linkedin.com"
- Phải là full URL: https://www.linkedin.com/in/username

Nếu KHÔNG TÌM THẤY → Trả về: ""`
  },
  {
    field_name: 'date_of_birth',
    display_name: 'Ngày sinh',
    field_type: 'string',
    is_required: false,
    priority: 4,
    prompt_template: `Trích xuất NGÀY SINH của ứng viên.

FORMAT: DD/MM/YYYY hoặc YYYY-MM-DD

VÍ DỤ: "13/10/1983" hoặc "1983-10-13"

Nếu KHÔNG TÌM THẤY → Trả về: ""`
  },
  {
    field_name: 'address',
    display_name: 'Địa chỉ',
    field_type: 'string',
    is_required: false,
    priority: 5,
    prompt_template: `Trích xuất ĐỊA CHỈ HIỆN TẠI của ứng viên.

QUAN TRỌNG:
- Tìm trong phần "Thông tin cá nhân" hoặc "Personal Information"
- Lấy địa chỉ đầy đủ: số nhà, đường, phường/xã, quận/huyện, thành phố
- KHÔNG lấy địa chỉ công ty cũ

VÍ DỤ OUTPUT:
"123 Nguyễn Văn Linh, P. Tân Thuận Đông, Q.7, Tp.HCM"

Nếu KHÔNG TÌM THẤY → Trả về: ""`
  }
];

async function addPrompts() {
  console.log('🚀 Adding missing AI extraction prompts...\n');

  for (const prompt of newPrompts) {
    console.log(`📝 Adding prompt: ${prompt.field_name} (${prompt.display_name})...`);

    // Check if already exists
    const { data: existing } = await supabase
      .from('ai_extraction_prompts')
      .select('field_name')
      .eq('field_name', prompt.field_name)
      .single();

    if (existing) {
      console.log(`   ⚠️  Already exists, skipping\n`);
      continue;
    }

    // Insert new prompt
    const { error } = await supabase
      .from('ai_extraction_prompts')
      .insert(prompt);

    if (error) {
      console.error(`   ❌ Error:`, error.message, '\n');
    } else {
      console.log(`   ✅ Added successfully\n`);
    }
  }

  // Verify results
  console.log('\n' + '='.repeat(60));
  console.log('🔍 Verifying all prompts...\n');

  const { data: allPrompts, error } = await supabase
    .from('ai_extraction_prompts')
    .select('field_name, display_name, priority, is_required')
    .order('priority', { ascending: true });

  if (error) {
    console.error('❌ Failed to fetch prompts:', error.message);
  } else {
    console.log(`📋 Total prompts: ${allPrompts?.length || 0}\n`);
    allPrompts?.forEach((p, i) => {
      const required = p.is_required ? '✅ REQUIRED' : '⭕ Optional';
      console.log(`${i + 1}. [P${p.priority}] ${p.field_name} - ${p.display_name} ${required}`);
    });
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Script completed!\n');
}

addPrompts().catch(err => {
  console.error('💥 Script failed:', err);
  process.exit(1);
});
