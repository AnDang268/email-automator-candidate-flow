import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function runMigration() {
  console.log('🔧 Running migration: add field_mappings column...\n');

  const sql = fs.readFileSync(
    'd:/Document/SOURCE/email-automator-candidate-flow/supabase/migrations/20251104000001_add_field_mappings_to_ai_mapping_config.sql',
    'utf-8'
  );

  // Remove comments and split by semicolon
  const statements = sql
    .split('\n')
    .filter(line => !line.trim().startsWith('--') && line.trim())
    .join('\n')
    .split(';')
    .map(s => s.trim())
    .filter(Boolean);

  for (const statement of statements) {
    try {
      console.log('Executing:', statement.substring(0, 100) + '...');

      const { error } = await supabase.rpc('exec_sql', { sql: statement });

      if (error) {
        console.error('❌ Error:', error.message);
      } else {
        console.log('✅ Success\n');
      }
    } catch (err: any) {
      console.error('❌ Exception:', err.message);
    }
  }

  // Verify
  console.log('\n🔍 Verifying...');
  const { data, error } = await supabase
    .from('ai_mapping_config')
    .select('config_name, field_mappings')
    .limit(1)
    .single();

  if (error) {
    console.error('❌ Verification failed:', error);
    return;
  }

  console.log('✅ Migration complete!');
  console.log('Has field_mappings:', 'field_mappings' in data);
  console.log('field_mappings.candidates keys:', Object.keys((data.field_mappings as any)?.candidates || {}));
  console.log('field_mappings.candidate_profiles keys:', Object.keys((data.field_mappings as any)?.candidate_profiles || {}));
}

runMigration().catch(console.error);
