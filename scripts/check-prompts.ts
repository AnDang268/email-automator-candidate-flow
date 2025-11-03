// Check current number of AI prompts in database
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function checkPrompts() {
  console.log('🔍 Checking AI extraction prompts in database...\n');

  const { data, error } = await supabase
    .from('ai_extraction_prompts')
    .select('field_name, display_name, is_required, priority')
    .order('priority');

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  console.log(`📊 Total prompts: ${data.length}\n`);

  console.log('Field Name'.padEnd(30) + 'Display Name'.padEnd(30) + 'Required');
  console.log('='.repeat(80));

  data.forEach(p => {
    console.log(
      p.field_name.padEnd(30) +
      p.display_name.padEnd(30) +
      (p.is_required ? '✅' : '⭕')
    );
  });

  console.log('\n' + '='.repeat(80));
  console.log(`\n✅ Expected: 33 prompts (6 for candidates + 27 for candidate_profiles)`);
  console.log(`📊 Current:  ${data.length} prompts`);

  if (data.length < 33) {
    console.log('\n⚠️  Migrations chưa chạy! Chạy lệnh:');
    console.log('   npx supabase db push');
    console.log('\n   Hoặc double-click: run-migrations.bat');
  } else {
    console.log('\n✅ Migrations đã chạy đầy đủ!');
  }
}

checkPrompts().catch(console.error);
