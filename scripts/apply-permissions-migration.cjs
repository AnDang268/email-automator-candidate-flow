#!/usr/bin/env node

/**
 * Apply permissions migration to Supabase database
 * This script reads the migration file and applies it to the database
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// Load environment variables
require('dotenv').config();

const MIGRATION_FILE = 'supabase/migrations/20251122000000_add_permissions_column_to_roles.sql';

console.log('🚀 Applying migration:', MIGRATION_FILE);
console.log('');

// Check if migration file exists
const migrationPath = path.join(__dirname, '..', MIGRATION_FILE);
if (!fs.existsSync(migrationPath)) {
  console.error('❌ Migration file not found:', migrationPath);
  process.exit(1);
}

// Read migration SQL
const migrationSql = fs.readFileSync(migrationPath, 'utf-8');
console.log('📄 Migration SQL length:', migrationSql.length, 'characters');
console.log('');

// Check required environment variables
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing required environment variables:');
  console.error('   - VITE_SUPABASE_URL');
  console.error('   - SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

console.log('🔗 Connecting to Supabase...');
console.log('   URL:', SUPABASE_URL);
console.log('');

// Parse Supabase URL to get project reference
const projectRef = SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];

if (!projectRef) {
  console.error('❌ Could not extract project reference from Supabase URL');
  process.exit(1);
}

/**
 * Execute SQL using Supabase REST API
 */
async function executeSqlViaRestApi() {
  console.log('⚙️  Executing migration via REST API...');
  console.log('');

  const url = new URL(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`);

  const postData = JSON.stringify({
    sql_query: migrationSql
  });

  return new Promise((resolve, reject) => {
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(url, options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          resolve({ success: true, data });
        } else {
          resolve({ success: false, status: res.statusCode, data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

/**
 * Execute SQL by splitting into individual statements
 */
async function executeSqlStatements() {
  console.log('⚙️  Executing migration statement by statement...');
  console.log('');

  // Split SQL into statements
  const statements = migrationSql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📝 Found ${statements.length} SQL statements`);
  console.log('');

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i] + ';';
    console.log(`[${i + 1}/${statements.length}] Executing statement...`);

    try {
      const result = await executeSqlViaRestApi();
      if (result.success) {
        console.log('  ✅ Success');
        successCount++;
      } else {
        console.log('  ⚠️  Failed or skipped (may be expected)');
      }
    } catch (error) {
      console.log('  ❌ Error:', error.message);
      failCount++;
    }
  }

  console.log('');
  console.log('📊 Summary:');
  console.log(`   ✅ Success: ${successCount}`);
  console.log(`   ❌ Failed: ${failCount}`);
  console.log('');

  return successCount > 0;
}

/**
 * Main function
 */
async function main() {
  try {
    // Try executing via REST API first
    const result = await executeSqlViaRestApi();

    if (result.success) {
      console.log('✅ Migration applied successfully!');
      console.log('');
      console.log('Response:', result.data);
      process.exit(0);
    } else {
      console.log('⚠️  REST API method failed (status:', result.status, ')');
      console.log('Response:', result.data);
      console.log('');
    }
  } catch (error) {
    console.log('⚠️  REST API method not available:', error.message);
    console.log('');
  }

  // Show manual instructions
  console.log('==========================================');
  console.log('📋 MANUAL APPLICATION REQUIRED');
  console.log('==========================================');
  console.log('');
  console.log('Please apply the migration manually:');
  console.log('');
  console.log('1. Go to Supabase Dashboard SQL Editor:');
  console.log(`   https://supabase.com/dashboard/project/${projectRef}/sql/new`);
  console.log('');
  console.log('2. Copy the SQL from:');
  console.log(`   ${MIGRATION_FILE}`);
  console.log('');
  console.log('3. Paste into SQL Editor and click "Run"');
  console.log('');
  console.log('OR use the Supabase CLI:');
  console.log('');
  console.log('   npx supabase db push --linked');
  console.log('');
  console.log('==========================================');
}

// Run main function
main().catch(error => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});
