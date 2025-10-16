/**
 * Temporarily disable RLS for basic_assets to allow data insertion
 * WARNING: This should only be used in development!
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

const disableRLSSQL = `
-- Temporarily disable RLS for basic_assets (DEVELOPMENT ONLY!)
ALTER TABLE public.basic_assets DISABLE ROW LEVEL SECURITY;

-- Grant all permissions to anon role
GRANT ALL ON public.basic_assets TO anon;
GRANT ALL ON public.basic_assets TO authenticated;
`;

async function disableRLS() {
  console.log('⚠️  Disabling RLS for basic_assets table (DEVELOPMENT ONLY)...\n');

  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: disableRLSSQL
    });

    if (error) {
      console.error('❌ Failed to disable RLS:', error.message);
      console.log('\n📋 Please manually run this SQL in Supabase Dashboard:\n');
      console.log(disableRLSSQL);
      throw error;
    }

    console.log('✅ RLS disabled successfully!');
    console.log('   You can now insert data without RLS restrictions');
    console.log('\n⚠️  WARNING: Remember to re-enable RLS in production!');

  } catch (error) {
    console.error('\n❌ Error:', error);
    throw error;
  }
}

// Run
disableRLS()
  .then(() => {
    console.log('\n🎉 Completed!');
    process.exit(0);
  })
  .catch(() => {
    process.exit(1);
  });
