/**
 * Fix OCR Instance RLS Policy v2 - Fully Permissive
 * Emergency fix for delete issues
 */

import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

// Read env file
const envPath = path.join(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf-8');

// Extract Supabase URL
const urlMatch = envContent.match(/VITE_SUPABASE_URL="?https:\/\/([^."]+)\.supabase\.co"?/);
if (!urlMatch) {
  console.error('❌ Could not find Supabase URL in .env');
  process.exit(1);
}

const projectRef = urlMatch[1];

console.log('🔧 OCR Instance RLS Policy Fix v2 (Fully Permissive)');
console.log(`📍 Project: ${projectRef}`);
console.log('');

// Check if DB_PASSWORD is set
const dbPassword = process.env.DB_PASSWORD;

if (!dbPassword) {
  console.log('⚠️  This script needs database password.');
  console.log('📝 Get it from: https://supabase.com/dashboard/project/' + projectRef + '/settings/database');
  console.log('');
  console.log('💡 Run with:');
  console.log(`   DB_PASSWORD="your_password" npx tsx scripts/fix-ocr-rls-v2.ts`);
  console.log('');
  console.log('📋 Or apply this SQL manually in Supabase SQL Editor:\n');

  // Show the SQL
  const migrationPath = path.join(process.cwd(), 'supabase/migrations/20251102000001_fix_ocr_rls_permissive.sql');
  const sql = fs.readFileSync(migrationPath, 'utf-8');
  console.log('---');
  console.log(sql);
  console.log('---');

  process.exit(0);
}

// If password is provided, run migration
const connString = `postgresql://postgres.${projectRef}:${dbPassword}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

async function runFix() {
  const pool = new Pool({ connectionString: connString });

  try {
    console.log('🔗 Connecting to database...');
    const client = await pool.connect();
    console.log('✅ Connected!');
    console.log('');

    // Read migration file
    console.log('📄 Reading migration file v2...');
    const migrationPath = path.join(process.cwd(), 'supabase/migrations/20251102000001_fix_ocr_rls_permissive.sql');
    const sql = fs.readFileSync(migrationPath, 'utf-8');

    // Execute migration
    console.log('🔄 Applying fully permissive RLS policy...');
    await client.query(sql);
    console.log('✅ RLS policy updated successfully!');
    console.log('');

    console.log('✅ FIX APPLIED SUCCESSFULLY!');
    console.log('📋 Changes:');
    console.log('   ✓ All authenticated users can fully manage OCR instances');
    console.log('   ✓ Policy: USING (true) WITH CHECK (true)');
    console.log('   ✓ Delete should now work for all users');
    console.log('');
    console.log('⚠️  Note: This is a permissive policy for testing.');
    console.log('   You can restrict it later if needed.');

    client.release();
    await pool.end();

  } catch (err) {
    console.error('❌ Fix failed:', err);
    await pool.end();
    process.exit(1);
  }
}

if (dbPassword) {
  runFix();
}
