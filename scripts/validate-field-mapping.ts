/**
 * 🔍 Validation Script for Dynamic Field Mapping
 *
 * Checks if ai_mapping_config field_mappings match actual database schema
 */

// Database Schema (from migrations)
const DATABASE_SCHEMA = {
  candidates: {
    // Core fields (20250130000000_initial_schema.sql)
    id: 'UUID',
    full_name: 'TEXT NOT NULL',
    email: 'TEXT UNIQUE NOT NULL',
    phone: 'TEXT',
    cv_url: 'TEXT',
    created_at: 'TIMESTAMP',
    updated_at: 'TIMESTAMP',

    // Extended fields (20250131050000_add_missing_candidate_fields.sql)
    linkedin_url: 'TEXT',
    source: 'TEXT',
    gender: 'TEXT',

    // AI Enhanced fields (20250201000003_add_enhanced_ai_import_columns.sql)
    suggested_position: 'TEXT',
    career_level: 'TEXT',
    department: 'TEXT',
    address: 'TEXT',
    ai_confidence_score: 'NUMERIC(3,2)',
    processing_metadata: 'JSONB'
  },

  candidate_profiles: {
    // Core fields (20250201020000_create_candidate_profiles_table.sql)
    candidate_id: 'UUID PRIMARY KEY',
    birthday: 'DATE',
    marital_status: 'CHARACTER VARYING',
    nationality: 'CHARACTER VARYING',
    salary_expectation_low: 'NUMERIC',
    salary_expectation_high: 'NUMERIC',
    experience_years: 'INTEGER',
    career_level: 'CHARACTER VARYING',
    job_type: 'CHARACTER VARYING',
    preferred_location: 'CHARACTER VARYING',
    preferred_industries: 'TEXT',
    career_objectives: 'TEXT',
    language_skills: 'JSONB',
    certs: 'JSONB',
    education: 'JSONB',
    created_at: 'TIMESTAMP',
    updated_at: 'TIMESTAMP',

    // Additional fields (20250201000004_add_missing_candidate_profiles_columns.sql)
    skills: 'TEXT',
    cv_summary: 'TEXT',
    current_position: 'TEXT',
    current_company: 'TEXT',
    availability_date: 'DATE',
    work_history: 'JSONB',
    technical_skills: 'JSONB',
    soft_skills: 'JSONB',
    achievements: 'TEXT',
    professional_references: 'JSONB'
  }
};

// ai_mapping_config default fields (from migration 20251014010000_create_ai_mapping_config.sql)
const AI_MAPPING_CONFIG_FIELDS = {
  candidates: [
    'email',           // Priority 1
    'phone',           // Priority 2
    'full_name',       // Priority 3
    'date_of_birth',   // Priority 4 - ❌ NOT IN DATABASE!
    'address',         // Priority 5
    'gender'           // Priority 6
  ],

  candidate_profiles: [
    'current_position',        // Priority 7
    'current_company',         // Priority 8
    'years_of_experience',     // Priority 9 - ❌ MISMATCH! (DB: experience_years)
    'education_level',         // Priority 10 - ❌ NOT IN DATABASE!
    'major',                   // Priority 11 - ❌ NOT IN DATABASE!
    'skills',                  // Priority 12
    'certifications',          // Priority 13 - ❌ MISMATCH! (DB: certs)
    'languages',               // Priority 14 - ❌ MISMATCH! (DB: language_skills)
    'expected_salary',         // Priority 15 - ❌ MISMATCH! (DB: salary_expectation_low/high)
    'availability_date',       // Priority 16
    'linkedin_url',            // Priority 17 - ❌ IN WRONG TABLE! (should be candidates)
    'portfolio_url',           // Priority 18 - ❌ NOT IN DATABASE!
    'work_experience_json',    // Priority 19 - ❌ MISMATCH! (DB: work_history)
    'notes'                    // Priority 20 - ❌ NOT IN DATABASE!
  ]
};

interface ValidationIssue {
  severity: 'ERROR' | 'WARNING' | 'INFO';
  table: string;
  field: string;
  issue: string;
  fix?: string;
}

function validateMapping(): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // Check candidates table
  console.log('\n🔍 Validating candidates table mapping...\n');

  for (const field of AI_MAPPING_CONFIG_FIELDS.candidates) {
    if (!(field in DATABASE_SCHEMA.candidates)) {
      issues.push({
        severity: 'ERROR',
        table: 'candidates',
        field: field,
        issue: `Field "${field}" defined in ai_mapping_config but NOT in database schema`,
        fix: field === 'date_of_birth'
          ? `ALTER TABLE candidates ADD COLUMN date_of_birth DATE;`
          : `Remove from ai_mapping_config or add to database`
      });
    }
  }

  // Check candidate_profiles table
  console.log('🔍 Validating candidate_profiles table mapping...\n');

  for (const field of AI_MAPPING_CONFIG_FIELDS.candidate_profiles) {
    // Check if field exists in either table
    const inProfiles = field in DATABASE_SCHEMA.candidate_profiles;
    const inCandidates = field in DATABASE_SCHEMA.candidates;

    if (!inProfiles && !inCandidates) {
      // Field doesn't exist in any table
      issues.push({
        severity: 'ERROR',
        table: 'candidate_profiles',
        field: field,
        issue: `Field "${field}" NOT found in database`,
        fix: getFieldMigrationSuggestion(field)
      });
    } else if (inCandidates && !inProfiles) {
      // Field is in wrong table
      issues.push({
        severity: 'WARNING',
        table: 'candidate_profiles',
        field: field,
        issue: `Field "${field}" is in "candidates" table, not "candidate_profiles"`,
        fix: `Update ai_mapping_config to use "candidates.${field}" instead`
      });
    }
  }

  // Check for mismatches (different names)
  console.log('🔍 Checking for field name mismatches...\n');

  const FIELD_MISMATCHES = [
    {
      configField: 'years_of_experience',
      dbField: 'experience_years',
      table: 'candidate_profiles'
    },
    {
      configField: 'certifications',
      dbField: 'certs',
      table: 'candidate_profiles'
    },
    {
      configField: 'languages',
      dbField: 'language_skills',
      table: 'candidate_profiles'
    },
    {
      configField: 'expected_salary',
      dbField: 'salary_expectation_low + salary_expectation_high',
      table: 'candidate_profiles'
    },
    {
      configField: 'work_experience_json',
      dbField: 'work_history',
      table: 'candidate_profiles'
    }
  ];

  for (const mismatch of FIELD_MISMATCHES) {
    issues.push({
      severity: 'ERROR',
      table: mismatch.table,
      field: mismatch.configField,
      issue: `Field name mismatch: ai_mapping_config uses "${mismatch.configField}" but database has "${mismatch.dbField}"`,
      fix: `Update ai_mapping_config field name to "${mismatch.dbField}" OR add alias mapping in DynamicFieldMapper`
    });
  }

  return issues;
}

function getFieldMigrationSuggestion(field: string): string {
  const suggestions: Record<string, string> = {
    'education_level': `ALTER TABLE candidate_profiles ADD COLUMN education_level TEXT;`,
    'major': `ALTER TABLE candidate_profiles ADD COLUMN major TEXT;`,
    'portfolio_url': `ALTER TABLE candidate_profiles ADD COLUMN portfolio_url TEXT;`,
    'notes': `ALTER TABLE candidate_profiles ADD COLUMN notes TEXT;`,
    'date_of_birth': `ALTER TABLE candidates ADD COLUMN date_of_birth DATE;`
  };

  return suggestions[field] || `Add column "${field}" to appropriate table`;
}

function printValidationReport(issues: ValidationIssue[]) {
  console.log('\n' + '='.repeat(80));
  console.log('📊 VALIDATION REPORT: AI Mapping Config vs Database Schema');
  console.log('='.repeat(80) + '\n');

  const errors = issues.filter(i => i.severity === 'ERROR');
  const warnings = issues.filter(i => i.severity === 'WARNING');

  console.log(`❌ ERRORS: ${errors.length}`);
  console.log(`⚠️  WARNINGS: ${warnings.length}`);
  console.log(`✅ TOTAL ISSUES: ${issues.length}\n`);

  if (errors.length > 0) {
    console.log('\n🔴 CRITICAL ERRORS (Must Fix):\n');
    errors.forEach((issue, i) => {
      console.log(`${i + 1}. [${issue.table}] ${issue.field}`);
      console.log(`   Issue: ${issue.issue}`);
      if (issue.fix) {
        console.log(`   Fix: ${issue.fix}`);
      }
      console.log('');
    });
  }

  if (warnings.length > 0) {
    console.log('\n🟡 WARNINGS (Should Fix):\n');
    warnings.forEach((issue, i) => {
      console.log(`${i + 1}. [${issue.table}] ${issue.field}`);
      console.log(`   Issue: ${issue.issue}`);
      if (issue.fix) {
        console.log(`   Fix: ${issue.fix}`);
      }
      console.log('');
    });
  }

  console.log('\n' + '='.repeat(80));
  console.log('📝 SUMMARY OF FIXES NEEDED:\n');

  console.log('1. Update DynamicFieldMapper to handle field name aliases:');
  console.log('   - years_of_experience → experience_years');
  console.log('   - certifications → certs');
  console.log('   - languages → language_skills');
  console.log('   - work_experience_json → work_history');
  console.log('');

  console.log('2. Add missing database columns:');
  console.log('   - candidates.date_of_birth (DATE)');
  console.log('   - candidate_profiles.education_level (TEXT)');
  console.log('   - candidate_profiles.major (TEXT)');
  console.log('   - candidate_profiles.portfolio_url (TEXT)');
  console.log('   - candidate_profiles.notes (TEXT)');
  console.log('');

  console.log('3. Fix field table assignments:');
  console.log('   - linkedin_url should be in "candidates" not "candidate_profiles"');
  console.log('');

  console.log('4. Handle special cases:');
  console.log('   - expected_salary → split into salary_expectation_low + salary_expectation_high');
  console.log('');

  console.log('='.repeat(80) + '\n');
}

// Run validation
const issues = validateMapping();
printValidationReport(issues);

// Export for use in other scripts
export { DATABASE_SCHEMA, AI_MAPPING_CONFIG_FIELDS, validateMapping };
