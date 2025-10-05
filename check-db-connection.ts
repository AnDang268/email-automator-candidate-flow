/**
 * Quick script to check database connection and data
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function checkDatabase() {
  console.log('🔍 Checking database connection...\n')

  // 1. Check auth
  const { data: authData, error: authError } = await supabase.auth.getSession()
  console.log('1. Auth Session:', authData?.session ? '✅ Logged in' : '❌ Not logged in')
  if (authError) console.error('Auth error:', authError)

  // 2. Check candidates table
  console.log('\n2. Checking candidates table...')
  const { data: candidates, error: candidatesError, count } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: false })
    .limit(5)

  if (candidatesError) {
    console.error('❌ Candidates error:', candidatesError)
  } else {
    console.log(`✅ Candidates count: ${count}`)
    console.log(`✅ Sample data:`, candidates?.slice(0, 2))
  }

  // 3. Check applications table
  console.log('\n3. Checking applications table...')
  const { data: applications, error: applicationsError, count: appCount } = await supabase
    .from('applications')
    .select('*', { count: 'exact', head: false })
    .limit(5)

  if (applicationsError) {
    console.error('❌ Applications error:', applicationsError)
  } else {
    console.log(`✅ Applications count: ${appCount}`)
    console.log(`✅ Sample data:`, applications?.slice(0, 2))
  }

  // 4. Check basic_assets table
  console.log('\n4. Checking basic_assets table...')
  const { data: assets, error: assetsError, count: assetsCount } = await supabase
    .from('basic_assets')
    .select('*', { count: 'exact', head: false })
    .limit(5)

  if (assetsError) {
    console.error('❌ Basic assets error:', assetsError)
  } else {
    console.log(`✅ Basic assets count: ${assetsCount}`)
    console.log(`✅ Sample data:`, assets?.slice(0, 2))
  }

  // 5. Check RLS policies
  console.log('\n5. Checking RLS policies...')
  const { data: policies, error: policiesError } = await supabase
    .rpc('pg_policies')
    .select('*')
    .eq('tablename', 'candidates')

  if (policiesError) {
    console.log('⚠️ Cannot check policies directly (expected)')
  }

  console.log('\n✅ Database check complete!')
}

checkDatabase().catch(console.error)
