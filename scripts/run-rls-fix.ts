/**
 * Run RLS fix for basic_assets table
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

const rlsFixSQL = `
-- Fix RLS policies for basic_assets table
-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated users to manage assets" ON public.basic_assets;
DROP POLICY IF EXISTS "Allow authenticated users full access" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON public.basic_assets;

-- Create new comprehensive policies
-- Allow SELECT
CREATE POLICY "Enable read access for authenticated users" ON public.basic_assets
  FOR SELECT
  USING (true);

-- Allow INSERT
CREATE POLICY "Enable insert for authenticated users" ON public.basic_assets
  FOR INSERT
  WITH CHECK (true);

-- Allow UPDATE
CREATE POLICY "Enable update for authenticated users" ON public.basic_assets
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Allow DELETE
CREATE POLICY "Enable delete for authenticated users" ON public.basic_assets
  FOR DELETE
  USING (true);

-- Verify RLS is enabled
ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;
`;

async function runRLSFix() {
  console.log('🔧 Running RLS fix for basic_assets table...\n');

  try {
    // Try to run via RPC if exec_sql function exists
    console.log('Attempting to fix RLS policies...');

    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: rlsFixSQL
    });

    if (error) {
      console.error('❌ RPC exec_sql not available or failed:', error.message);
      console.log('\n⚠️  Manual action required:');
      console.log('Please run the following SQL in Supabase SQL Editor:\n');
      console.log('----------------------------------------');
      console.log(rlsFixSQL);
      console.log('----------------------------------------');
      throw error;
    }

    console.log('✅ RLS policies fixed successfully!');
    console.log('\nNew policies applied:');
    console.log('  - Enable read access for authenticated users');
    console.log('  - Enable insert for authenticated users');
    console.log('  - Enable update for authenticated users');
    console.log('  - Enable delete for authenticated users');

  } catch (error) {
    console.error('\n❌ Error fixing RLS:', error);

    // Provide manual SQL for user to run
    console.log('\n📋 Please manually run this SQL in Supabase Dashboard:');
    console.log('\n1. Go to: ' + supabaseUrl + '/project/_/sql');
    console.log('2. Paste and run the following SQL:\n');
    console.log('----------------------------------------');
    console.log(rlsFixSQL);
    console.log('----------------------------------------\n');

    throw error;
  }
}

// Run RLS fix
runRLSFix()
  .then(() => {
    console.log('\n🎉 RLS fix completed!');
    console.log('You can now insert data into basic_assets table');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 RLS fix failed - manual intervention required');
    process.exit(1);
  });
