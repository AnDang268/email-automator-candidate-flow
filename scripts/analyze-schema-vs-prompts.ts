/**
 * Analyze AI Extraction Prompts vs Database Schema
 *
 * Purpose: Compare current AI prompts with candidates & candidate_profiles schema
 * to ensure all database fields have corresponding prompts
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

// Complete candidate_profiles schema from user's message
const CANDIDATE_PROFILES_SCHEMA = {
  // Basic info
  birthday: { type: 'date', nullable: true, description: 'Ngày sinh' },
  marital_status: { type: 'string', nullable: true, description: 'Tình trạng hôn nhân' },
  nationality: { type: 'string', nullable: true, description: 'Quốc tịch' },

  // Salary
  salary_expectation_low: { type: 'numeric', nullable: true, description: 'Mức lương tối thiểu' },
  salary_expectation_high: { type: 'numeric', nullable: true, description: 'Mức lương tối đa' },

  // Experience
  experience_years: { type: 'integer', nullable: true, description: 'Số năm kinh nghiệm' },
  career_level: { type: 'string', nullable: true, description: 'Cấp bậc (Junior, Senior, etc.)' },

  // Job preferences
  job_type: { type: 'string', nullable: true, description: 'Loại công việc (full_time, part_time, etc.)' },
  preferred_location: { type: 'string', nullable: true, description: 'Địa điểm mong muốn' },
  preferred_industries: { type: 'text', nullable: true, description: 'Ngành nghề mong muốn' },
  career_objectives: { type: 'text', nullable: true, description: 'Mục tiêu nghề nghiệp' },

  // Skills (JSONB)
  language_skills: { type: 'jsonb', nullable: true, description: 'Kỹ năng ngôn ngữ' },
  technical_skills: { type: 'jsonb', nullable: true, description: 'Kỹ năng kỹ thuật' },
  soft_skills: { type: 'jsonb', nullable: true, description: 'Kỹ năng mềm' },

  // Certifications & Education (JSONB)
  certs: { type: 'jsonb', nullable: true, description: 'Chứng chỉ' },
  education: { type: 'jsonb', nullable: true, description: 'Học vấn' },
  education_level: { type: 'text', nullable: true, description: 'Trình độ học vấn' },
  major: { type: 'text', nullable: true, description: 'Chuyên ngành' },

  // Career info
  skills: { type: 'text', nullable: true, description: 'Kỹ năng tổng hợp' },
  cv_summary: { type: 'text', nullable: true, description: 'Tóm tắt CV' },
  current_position: { type: 'text', nullable: true, description: 'Vị trí hiện tại' },
  current_company: { type: 'text', nullable: true, description: 'Công ty hiện tại' },
  availability_date: { type: 'date', nullable: true, description: 'Ngày có thể bắt đầu' },

  // Work history & achievements (JSONB)
  work_history: { type: 'jsonb', nullable: true, description: 'Lịch sử làm việc' },
  achievements: { type: 'text', nullable: true, description: 'Thành tích' },
  professional_references: { type: 'jsonb', nullable: true, description: 'Người tham chiếu' },

  // Other
  portfolio_url: { type: 'text', nullable: true, description: 'Link portfolio' },
  notes: { type: 'text', nullable: true, description: 'Ghi chú' }
};

// Candidates table schema (basic info only)
const CANDIDATES_SCHEMA = {
  full_name: { type: 'string', nullable: false, description: 'Họ tên' },
  email: { type: 'string', nullable: false, description: 'Email' },
  phone: { type: 'string', nullable: true, description: 'Số điện thoại' },
  address: { type: 'string', nullable: true, description: 'Địa chỉ' },
  gender: { type: 'string', nullable: true, description: 'Giới tính' },
  linkedin_url: { type: 'string', nullable: true, description: 'LinkedIn URL' }
};

async function analyzeSchemaVsPrompts() {
  console.log('🔍 ANALYZING AI PROMPTS VS DATABASE SCHEMA');
  console.log('═'.repeat(80));
  console.log();

  // Get all active prompts
  const { data: prompts, error } = await supabase
    .from('ai_extraction_prompts')
    .select('field_name, display_name, field_type, is_active, priority')
    .eq('is_active', true)
    .order('priority');

  if (error) {
    console.error('❌ Error fetching prompts:', error);
    return;
  }

  const promptFieldNames = new Set(prompts.map(p => p.field_name));

  console.log(`📊 Current Status:`);
  console.log(`   Active AI Prompts: ${prompts.length}`);
  console.log(`   candidates fields: ${Object.keys(CANDIDATES_SCHEMA).length}`);
  console.log(`   candidate_profiles fields: ${Object.keys(CANDIDATE_PROFILES_SCHEMA).length}`);
  console.log(`   Total database fields: ${Object.keys(CANDIDATES_SCHEMA).length + Object.keys(CANDIDATE_PROFILES_SCHEMA).length}`);
  console.log();

  console.log('═'.repeat(80));
  console.log('📋 CURRENT AI EXTRACTION PROMPTS');
  console.log('═'.repeat(80));
  prompts.forEach(p => {
    console.log(`${p.priority}. ${p.field_name} (${p.field_type}) - ${p.display_name}`);
  });
  console.log();

  console.log('═'.repeat(80));
  console.log('✅ CANDIDATES TABLE - COVERAGE ANALYSIS');
  console.log('═'.repeat(80));

  const candidatesFieldsWithPrompts: string[] = [];
  const candidatesFieldsMissingPrompts: string[] = [];

  Object.keys(CANDIDATES_SCHEMA).forEach(field => {
    if (promptFieldNames.has(field)) {
      console.log(`✅ ${field} - Has prompt`);
      candidatesFieldsWithPrompts.push(field);
    } else {
      console.log(`❌ ${field} - MISSING prompt`);
      candidatesFieldsMissingPrompts.push(field);
    }
  });

  console.log();
  console.log(`Coverage: ${candidatesFieldsWithPrompts.length}/${Object.keys(CANDIDATES_SCHEMA).length} (${Math.round(candidatesFieldsWithPrompts.length / Object.keys(CANDIDATES_SCHEMA).length * 100)}%)`);
  console.log();

  console.log('═'.repeat(80));
  console.log('✅ CANDIDATE_PROFILES TABLE - COVERAGE ANALYSIS');
  console.log('═'.repeat(80));

  const profilesFieldsWithPrompts: string[] = [];
  const profilesFieldsMissingPrompts: string[] = [];

  Object.keys(CANDIDATE_PROFILES_SCHEMA).forEach(field => {
    const schema = CANDIDATE_PROFILES_SCHEMA[field];
    if (promptFieldNames.has(field)) {
      console.log(`✅ ${field} (${schema.type}) - ${schema.description}`);
      profilesFieldsWithPrompts.push(field);
    } else {
      console.log(`❌ ${field} (${schema.type}) - ${schema.description} - MISSING PROMPT`);
      profilesFieldsMissingPrompts.push(field);
    }
  });

  console.log();
  console.log(`Coverage: ${profilesFieldsWithPrompts.length}/${Object.keys(CANDIDATE_PROFILES_SCHEMA).length} (${Math.round(profilesFieldsWithPrompts.length / Object.keys(CANDIDATE_PROFILES_SCHEMA).length * 100)}%)`);
  console.log();

  console.log('═'.repeat(80));
  console.log('📊 SUMMARY');
  console.log('═'.repeat(80));
  console.log();
  console.log('📌 MISSING PROMPTS FOR candidates TABLE:');
  if (candidatesFieldsMissingPrompts.length === 0) {
    console.log('   ✅ All fields covered!');
  } else {
    candidatesFieldsMissingPrompts.forEach(field => {
      console.log(`   ❌ ${field} - ${CANDIDATES_SCHEMA[field].description}`);
    });
  }
  console.log();

  console.log('📌 MISSING PROMPTS FOR candidate_profiles TABLE:');
  if (profilesFieldsMissingPrompts.length === 0) {
    console.log('   ✅ All fields covered!');
  } else {
    profilesFieldsMissingPrompts.forEach(field => {
      const schema = CANDIDATE_PROFILES_SCHEMA[field];
      console.log(`   ❌ ${field} (${schema.type}) - ${schema.description}`);
    });
  }
  console.log();

  console.log('═'.repeat(80));
  console.log('🎯 RECOMMENDATION');
  console.log('═'.repeat(80));
  console.log();

  const totalMissing = candidatesFieldsMissingPrompts.length + profilesFieldsMissingPrompts.length;

  if (totalMissing === 0) {
    console.log('✅ Perfect! All database fields have corresponding AI extraction prompts.');
  } else {
    console.log(`⚠️  Need to create ${totalMissing} AI extraction prompts to cover all database fields.`);
    console.log();
    console.log('Priority recommendations:');
    console.log('1. ⭐ High priority (candidates table fields - required for basic import)');
    candidatesFieldsMissingPrompts.forEach(field => {
      console.log(`   - ${field}`);
    });
    console.log();
    console.log('2. 📋 Medium priority (candidate_profiles basic fields)');
    const basicProfileFields = ['birthday', 'marital_status', 'nationality', 'salary_expectation_low',
                                'salary_expectation_high', 'experience_years', 'career_level',
                                'current_position', 'current_company', 'education_level', 'major'];
    const missingBasicProfile = profilesFieldsMissingPrompts.filter(f => basicProfileFields.includes(f));
    missingBasicProfile.forEach(field => {
      console.log(`   - ${field}`);
    });
    console.log();
    console.log('3. 📝 Low priority (advanced fields - can extract to notes)');
    const missingAdvancedProfile = profilesFieldsMissingPrompts.filter(f => !basicProfileFields.includes(f));
    missingAdvancedProfile.forEach(field => {
      console.log(`   - ${field}`);
    });
  }

  console.log();
  console.log('═'.repeat(80));
  console.log('💡 NEXT STEPS');
  console.log('═'.repeat(80));
  console.log('1. Create migration to add missing prompts');
  console.log('2. Update dynamicFieldMapper to use all available prompts');
  console.log('3. Any data not matching prompts → put in notes field');
  console.log();
}

analyzeSchemaVsPrompts().catch(console.error);
