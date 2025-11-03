/**
 * 🔍 Verify AI Prompts Configuration
 * 
 * Script kiểm tra:
 * 1. Số lượng prompts trong database
 * 2. Mapping với database schema
 * 3. AI extraction service initialization
 * 
 * Usage:
 * npx tsx scripts/verify-ai-prompts.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load .env file
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing environment variables!');
  console.error('   Please check .env file has:');
  console.error('   - VITE_SUPABASE_URL');
  console.error('   - VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function verifyAIPrompts() {
  console.log('🔍 Verifying AI Prompts Configuration...\n');

  try {
    // 1. Count active prompts
    const { data: prompts, error: promptsError } = await supabase
      .from('ai_extraction_prompts')
      .select('field_name, display_name, field_type, is_required, is_active, priority')
      .eq('is_active', true)
      .order('priority');

    if (promptsError) {
      console.error('❌ Error fetching prompts:', promptsError);
      return;
    }

    console.log(`✅ Total active prompts: ${prompts?.length || 0}`);

    if (!prompts || prompts.length === 0) {
      console.error('❌ NO PROMPTS FOUND! Run migration first:');
      console.error('   npx supabase db push');
      return;
    }

    // 2. Group by table
    const candidatesFields = [
      'full_name', 'email', 'phone', 'address', 'linkedin_url', 'gender'
    ];

    const candidateProfilesFields = [
      'birthday', 'marital_status', 'nationality', 
      'salary_expectation_low', 'salary_expectation_high',
      'experience_years', 'career_level', 'education_level', 'major',
      'current_position', 'current_company', 'preferred_location',
      'job_type', 'preferred_industries', 'availability_date',
      'cv_summary', 'achievements', 'portfolio_url',
      'language_skills', 'technical_skills', 'soft_skills',
      'certs', 'education', 'work_history', 'professional_references',
      'skills', 'career_objectives'
    ];

    console.log('\n📊 Field Distribution:');
    console.log('─────────────────────────────────────');

    const candidatesPrompts = prompts.filter(p => candidatesFields.includes(p.field_name));
    const profilesPrompts = prompts.filter(p => candidateProfilesFields.includes(p.field_name));
    const unknownPrompts = prompts.filter(p => 
      !candidatesFields.includes(p.field_name) && 
      !candidateProfilesFields.includes(p.field_name)
    );

    console.log(`📋 candidates table: ${candidatesPrompts.length} prompts`);
    candidatesPrompts.forEach(p => {
      const required = p.is_required ? '⭐ REQUIRED' : '  optional';
      console.log(`   ${required} - ${p.field_name} (${p.field_type})`);
    });

    console.log(`\n📋 candidate_profiles table: ${profilesPrompts.length} prompts`);
    profilesPrompts.forEach(p => {
      const required = p.is_required ? '⭐ REQUIRED' : '  optional';
      console.log(`   ${required} - ${p.field_name} (${p.field_type})`);
    });

    if (unknownPrompts.length > 0) {
      console.log(`\n⚠️  Unknown prompts (not mapped): ${unknownPrompts.length}`);
      unknownPrompts.forEach(p => {
        console.log(`   - ${p.field_name}`);
      });
    }

    // 3. Check required fields
    console.log('\n⭐ Required Fields:');
    console.log('─────────────────────────────────────');
    const requiredPrompts = prompts.filter(p => p.is_required);
    if (requiredPrompts.length === 0) {
      console.warn('⚠️  No required prompts found!');
    } else {
      requiredPrompts.forEach(p => {
        console.log(`   ✅ ${p.field_name} (priority: ${p.priority})`);
      });
    }

    // 4. Check field types
    console.log('\n📝 Field Type Distribution:');
    console.log('─────────────────────────────────────');
    const fieldTypes = prompts.reduce((acc, p) => {
      acc[p.field_type] = (acc[p.field_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    Object.entries(fieldTypes).forEach(([type, count]) => {
      console.log(`   ${type}: ${count} fields`);
    });

    // 5. Check AI mapping config
    console.log('\n🔧 AI Mapping Config:');
    console.log('─────────────────────────────────────');
    const { data: configs, error: configsError } = await supabase
      .from('ai_mapping_config')
      .select('id, config_name, enabled')
      .eq('enabled', true);

    if (configsError) {
      console.error('❌ Error fetching config:', configsError);
    } else if (!configs || configs.length === 0) {
      console.warn('⚠️  No active AI mapping config found!');
      console.warn('   Create one via: /system-admin?tab=ai&section=mapping');
    } else {
      console.log(`✅ Active config: "${configs[0].config_name}"`);
    }

    // 6. Check AI providers
    console.log('\n🤖 AI Providers:');
    console.log('─────────────────────────────────────');
    const { data: providers, error: providersError } = await supabase
      .from('ai_providers')
      .select('id, display_name, provider, is_active, is_default')
      .eq('is_active', true);

    if (providersError) {
      console.error('❌ Error fetching providers:', providersError);
    } else if (!providers || providers.length === 0) {
      console.warn('⚠️  No active AI provider found!');
      console.warn('   Configure via: /system-admin?tab=ai');
    } else {
      const defaultProvider = providers.find(p => p.is_default);
      if (defaultProvider) {
        console.log(`✅ Default provider: ${defaultProvider.display_name} (${defaultProvider.provider})`);
      } else {
        console.warn(`⚠️  ${providers.length} active providers, but none set as default`);
      }
    }

    // 7. Summary
    console.log('\n═════════════════════════════════════');
    console.log('📊 VERIFICATION SUMMARY');
    console.log('═════════════════════════════════════\n');

    const checks = [
      { name: 'Total prompts', value: prompts.length, expected: 33, pass: prompts.length >= 32 },
      { name: 'Required fields', value: requiredPrompts.length, expected: 3, pass: requiredPrompts.length >= 2 },
      { name: 'Active config', value: configs?.length || 0, expected: 1, pass: (configs?.length || 0) >= 1 },
      { name: 'Active provider', value: providers?.length || 0, expected: 1, pass: (providers?.length || 0) >= 1 },
    ];

    checks.forEach(check => {
      const status = check.pass ? '✅' : '❌';
      console.log(`${status} ${check.name}: ${check.value} (expected: ${check.expected})`);
    });

    const allPass = checks.every(c => c.pass);
    if (allPass) {
      console.log('\n🎉 ALL CHECKS PASSED! AI extraction should work correctly.');
    } else {
      console.log('\n⚠️  SOME CHECKS FAILED! Fix issues above before importing CVs.');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run verification
verifyAIPrompts().then(() => {
  console.log('\n✅ Verification completed.');
  process.exit(0);
}).catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
