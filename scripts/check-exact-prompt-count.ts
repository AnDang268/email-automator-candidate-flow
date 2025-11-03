import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

async function checkPrompts() {
  console.log('🔍 KIỂM TRA PROMPTS TRONG DATABASE');
  console.log('═'.repeat(80));

  // Get all prompts
  const { data: allPrompts, error } = await supabase
    .from('ai_extraction_prompts')
    .select('field_name, display_name, is_active, priority')
    .order('priority');

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log('📊 TẤT CẢ PROMPTS:');
  console.log('─'.repeat(80));
  allPrompts.forEach((p, i) => {
    const status = p.is_active ? '✅' : '❌';
    console.log(`${i + 1}. ${status} ${p.field_name} (P${p.priority}) - ${p.display_name}`);
  });
  console.log('─'.repeat(80));
  console.log(`Tổng: ${allPrompts.length} prompts`);
  console.log();

  const activePrompts = allPrompts.filter(p => p.is_active);
  console.log(`✅ Active: ${activePrompts.length} prompts`);
  console.log(`❌ Inactive: ${allPrompts.length - activePrompts.length} prompts`);
  console.log();

  console.log('═'.repeat(80));
  console.log('🎯 KẾT LUẬN:');
  console.log('═'.repeat(80));

  const requiredTotal = 33; // 6 candidates + 27 profiles

  if (activePrompts.length === 12) {
    console.log('⚠️  CÓ 12 PROMPTS - Thiếu', requiredTotal - 12, 'prompts');
    console.log('Migration 20251026000000 chỉ thêm được một phần.');
  } else if (activePrompts.length === 13) {
    console.log('⚠️  CÓ 13 PROMPTS - Thiếu', requiredTotal - 13, 'prompts');
    console.log('Có thể có 1 prompt được thêm từ migration khác.');
  } else if (activePrompts.length >= 33) {
    console.log('✅ ĐỦ PROMPTS!');
  } else {
    console.log(`⚠️  CÓ ${activePrompts.length} PROMPTS - Thiếu ${requiredTotal - activePrompts.length} prompts`);
  }

  console.log();
  console.log('Cần có: 33 prompts (6 cho candidates + 27 cho candidate_profiles)');
}

checkPrompts().catch(console.error);
