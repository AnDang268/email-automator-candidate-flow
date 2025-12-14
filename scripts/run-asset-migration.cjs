// Run asset management system migration
const fs = require('fs');
const path = require('path');
const https = require('https');

// Load environment variables from .env file
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([A-Z_]+)=(.*)$/);
    if (match && !line.startsWith('#')) {
      const key = match[1];
      let value = match[2].trim();
      // Remove quotes if present
      value = value.replace(/^["'](.*)["']$/, '$1');
      process.env[key] = value;
    }
  });
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const MIGRATION_FILE = 'supabase/migrations/20251214000000_clean_rebuild_asset_system.sql';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Error: Missing environment variables');
  console.error('Required: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

console.log('🚀 Running migration:', MIGRATION_FILE);
console.log('📊 Database:', SUPABASE_URL);
console.log('');

const migrationPath = path.join(__dirname, '..', MIGRATION_FILE);

if (!fs.existsSync(migrationPath)) {
  console.error('❌ Migration file not found:', migrationPath);
  process.exit(1);
}

const sql = fs.readFileSync(migrationPath, 'utf-8');

console.log('📄 Migration SQL length:', sql.length, 'chars');
console.log('📝 Executing migration...\n');

// Split SQL into individual statements
const statements = sql
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0 && !s.startsWith('--'));

console.log(`📦 Total statements to execute: ${statements.length}\n`);

let successCount = 0;
let failCount = 0;
let currentStep = '';

async function executeStatement(stmt, index) {
  // Detect what type of statement this is
  if (stmt.includes('STEP 1')) currentStep = 'STEP 1: Backing up data';
  else if (stmt.includes('STEP 2')) currentStep = 'STEP 2: Dropping old tables';
  else if (stmt.includes('STEP 3')) currentStep = 'STEP 3: Extending profiles';
  else if (stmt.includes('STEP 4')) currentStep = 'STEP 4: Extending network_devices';
  else if (stmt.includes('STEP 5')) currentStep = 'STEP 5: Creating assets table';
  else if (stmt.includes('STEP 6')) currentStep = 'STEP 6: Creating user_resources';
  else if (stmt.includes('STEP 7')) currentStep = 'STEP 7: Creating linking tables';
  else if (stmt.includes('STEP 8')) currentStep = 'STEP 8: Creating views';

  if (currentStep && index > 0) {
    console.log(`\n🔄 ${currentStep}`);
  }

  const stmtPreview = stmt.substring(0, 100).replace(/\n/g, ' ');
  console.log(`  [${index + 1}/${statements.length}] ${stmtPreview}...`);

  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      query: stmt + ';'
    });

    const options = {
      hostname: SUPABASE_URL.replace('https://', '').replace('http://', ''),
      path: '/rest/v1/rpc/exec_sql',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'apikey': SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`
      }
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          console.log(`    ✅ Success`);
          successCount++;
          resolve(true);
        } else if (data.includes('already exists') || data.includes('IF NOT EXISTS')) {
          console.log(`    ⚠️  Already exists (skipped)`);
          successCount++;
          resolve(true);
        } else {
          console.log(`    ❌ Failed: HTTP ${res.statusCode}`, data.substring(0, 200));
          failCount++;
          resolve(false);
        }
      });
    });

    req.on('error', (error) => {
      console.error(`    ❌ Error:`, error.message);
      failCount++;
      resolve(false);
    });

    req.write(postData);
    req.end();
  });
}

async function runMigration() {
  for (let i = 0; i < statements.length; i++) {
    await executeStatement(statements[i], i);
    // Small delay to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Migration Summary:');
  console.log('='.repeat(60));
  console.log(`   ✅ Success: ${successCount}`);
  console.log(`   ❌ Failed: ${failCount}`);
  console.log('='.repeat(60));

  if (failCount === 0) {
    console.log('\n✅ Migration completed successfully!');
    console.log('👉 Next steps: Verify tables and run data import\n');
  } else {
    console.log('\n⚠️  Migration completed with some errors');
    console.log('👉 Check the errors above and retry if needed\n');
    process.exit(1);
  }
}

runMigration().catch(error => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});
