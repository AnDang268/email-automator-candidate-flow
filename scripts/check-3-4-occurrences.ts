import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

async function check() {
  const { data } = await supabase
    .from('email_templates')
    .select('template_code, body_template')
    .eq('is_active', true)
    .ilike('body_template', '%{{companyName}}%');

  if (!data) return;

  for (const t of data) {
    const count = (t.body_template.match(/\{\{companyName\}\}/g) || []).length;

    if (count >= 3) {
      console.log('\n' + '='.repeat(80));
      console.log(`${t.template_code} - ${count} occurrences`);
      console.log('='.repeat(80));

      // Show all positions
      let index = 0;
      let pos = 1;
      while ((index = t.body_template.indexOf('{{companyName}}', index)) !== -1) {
        const before = t.body_template.substring(Math.max(0, index - 60), index);
        const after = t.body_template.substring(index + 15, Math.min(t.body_template.length, index + 75));
        console.log(`\n${pos}. Position ${index}:`);
        console.log(`   ...${before}{{companyName}}${after}...`);
        index += 15;
        pos++;
      }

      // Show last 400 chars
      console.log('\n' + '-'.repeat(80));
      console.log('LAST 400 CHARACTERS:');
      console.log('-'.repeat(80));
      console.log(t.body_template.slice(-400));
    }
  }
}

check();
