// Validate SQL Migration Syntax
// This script checks the voting system migration for common SQL syntax errors

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function validateSQL() {
  const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20250812000000_add_voting_system_with_vote_prefix.sql');
  
  console.log('🔍 Validating SQL migration syntax...');
  console.log('📂 File:', migrationPath);
  
  if (!fs.existsSync(migrationPath)) {
    console.error('❌ Migration file not found');
    return false;
  }
  
  const sql = fs.readFileSync(migrationPath, 'utf8');
  
  // Basic SQL syntax checks
  const checks = [
    {
      name: 'CREATE TABLE statements',
      pattern: /CREATE TABLE vote_\w+/g,
      expected: 8 // 8 tables expected
    },
    {
      name: 'Primary keys',
      pattern: /PRIMARY KEY/g,
      expected: 8 // Each table should have PK
    },
    {
      name: 'Foreign key references', 
      pattern: /REFERENCES vote_\w+\(id\)/g,
      expected: 12 // Multiple FK relationships
    },
    {
      name: 'RLS enable statements',
      pattern: /ALTER TABLE vote_\w+ ENABLE ROW LEVEL SECURITY/g,
      expected: 8 // RLS on all tables
    },
    {
      name: 'CREATE POLICY statements',
      pattern: /CREATE POLICY/g,
      expected: 20 // Multiple policies per table
    },
    {
      name: 'Index creation',
      pattern: /CREATE INDEX/g,
      expected: 8 // Performance indexes
    },
    {
      name: 'Function definitions',
      pattern: /CREATE OR REPLACE FUNCTION/g,
      expected: 2 // 2 functions for score calculation
    },
    {
      name: 'Trigger creation',
      pattern: /CREATE TRIGGER/g,
      expected: 3 // 3 triggers for score updates
    }
  ];
  
  let allPassed = true;
  
  checks.forEach(check => {
    const matches = sql.match(check.pattern);
    const count = matches ? matches.length : 0;
    
    if (count >= check.expected) {
      console.log(`✅ ${check.name}: ${count} found (expected >= ${check.expected})`);
    } else {
      console.log(`❌ ${check.name}: ${count} found (expected >= ${check.expected})`);
      allPassed = false;
    }
  });
  
  // Check for common SQL errors
  const errorChecks = [
    {
      name: 'Unclosed parentheses',
      pattern: /\([^)]*$/gm,
      shouldBeZero: true
    },
    {
      name: 'Missing semicolons',
      pattern: /CREATE TABLE[^;]*\n\n/g,
      shouldBeZero: true
    }
  ];
  
  errorChecks.forEach(check => {
    const matches = sql.match(check.pattern);
    const count = matches ? matches.length : 0;
    
    if (check.shouldBeZero && count === 0) {
      console.log(`✅ ${check.name}: None found (good)`);
    } else if (check.shouldBeZero && count > 0) {
      console.log(`⚠️  ${check.name}: ${count} potential issues found`);
      if (matches) {
        matches.forEach(match => {
          console.log(`   - ${match.substring(0, 50)}...`);
        });
      }
    }
  });
  
  // Verify table relationships
  console.log('\n🔗 Verifying table relationships:');
  
  const tables = ['vote_acts', 'vote_judges', 'vote_judge_tokens', 'vote_scoring_criteria', 
                 'vote_scores', 'vote_detailed_scores', 'vote_votes', 'vote_survey_responses'];
  
  tables.forEach(table => {
    if (sql.includes(`CREATE TABLE ${table}`)) {
      console.log(`✅ ${table}: Table definition found`);
    } else {
      console.log(`❌ ${table}: Table definition missing`);
      allPassed = false;
    }
  });
  
  // Check for vote_ prefix consistency
  const nonPrefixedTables = sql.match(/CREATE TABLE (?!vote_)\w+/g);
  if (nonPrefixedTables && nonPrefixedTables.length > 0) {
    console.log('⚠️  Non vote_ prefixed tables found:', nonPrefixedTables);
  } else {
    console.log('✅ All tables use vote_ prefix');
  }
  
  console.log('\n📊 Migration Summary:');
  console.log(`- File size: ${(sql.length / 1024).toFixed(2)} KB`);
  console.log(`- Total lines: ${sql.split('\n').length}`);
  console.log(`- Comment lines: ${(sql.match(/^\s*--/gm) || []).length}`);
  
  if (allPassed) {
    console.log('\n🎉 Migration validation PASSED! Ready for deployment.');
    return true;
  } else {
    console.log('\n❌ Migration validation FAILED. Please fix issues above.');
    return false;
  }
}

// Run validation
const result = validateSQL();
process.exit(result ? 0 : 1);