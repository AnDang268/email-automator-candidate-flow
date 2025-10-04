/**
 * Check existing data in database
 * Kiểm tra dữ liệu đã có trong database trước khi import
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function checkData() {
  console.log('🔍 Checking existing data in database...\n')

  // Check basic_assets
  const { data: assets, error: assetsError } = await supabase
    .from('basic_assets')
    .select('category, COUNT(*)', { count: 'exact' })
    .not('category', 'is', null)

  if (!assetsError) {
    console.log('📦 BASIC_ASSETS:')
    const { count } = await supabase
      .from('basic_assets')
      .select('*', { count: 'exact', head: true })
    console.log(`   Total records: ${count}`)

    // Group by category
    const { data: byCategory } = await supabase
      .from('basic_assets')
      .select('category')

    if (byCategory) {
      const grouped = byCategory.reduce((acc: any, curr) => {
        acc[curr.category] = (acc[curr.category] || 0) + 1
        return acc
      }, {})

      Object.entries(grouped).forEach(([category, count]) => {
        console.log(`   - ${category}: ${count}`)
      })
    }
  }

  // Check user_resources
  console.log('\n👥 USER_RESOURCES:')
  const { count: resourcesCount } = await supabase
    .from('user_resources')
    .select('*', { count: 'exact', head: true })
  console.log(`   Total records: ${resourcesCount}`)

  const { data: byType } = await supabase
    .from('user_resources')
    .select('resource_type')

  if (byType) {
    const grouped = byType.reduce((acc: any, curr) => {
      acc[curr.resource_type] = (acc[curr.resource_type] || 0) + 1
      return acc
    }, {})

    Object.entries(grouped).forEach(([type, count]) => {
      console.log(`   - ${type}: ${count}`)
    })
  }

  // Check contracts
  console.log('\n📄 CONTRACTS:')
  const { count: contractsCount } = await supabase
    .from('contracts')
    .select('*', { count: 'exact', head: true })
  console.log(`   Total records: ${contractsCount}`)

  const { data: byContractType } = await supabase
    .from('contracts')
    .select('contract_type')

  if (byContractType) {
    const grouped = byContractType.reduce((acc: any, curr) => {
      acc[curr.contract_type] = (acc[curr.contract_type] || 0) + 1
      return acc
    }, {})

    Object.entries(grouped).forEach(([type, count]) => {
      console.log(`   - ${type}: ${count}`)
    })
  }

  // Check network_devices
  console.log('\n🌐 NETWORK_DEVICES:')
  const { count: networkCount } = await supabase
    .from('network_devices')
    .select('*', { count: 'exact', head: true })
  console.log(`   Total records: ${networkCount}`)

  // Sample data from basic_assets
  console.log('\n📋 Sample BASIC_ASSETS (first 5):')
  const { data: sampleAssets } = await supabase
    .from('basic_assets')
    .select('asset_code, asset_name, category, department, assigned_to, created_at')
    .order('created_at', { ascending: false })
    .limit(5)

  if (sampleAssets) {
    console.table(sampleAssets)
  }

  // Sample data from user_resources
  console.log('\n📋 Sample USER_RESOURCES (first 5):')
  const { data: sampleResources } = await supabase
    .from('user_resources')
    .select('employee_name, resource_type, resource_name, department, created_at')
    .order('created_at', { ascending: false })
    .limit(5)

  if (sampleResources) {
    console.table(sampleResources)
  }

  // Check for data created today
  const today = new Date().toISOString().split('T')[0]
  console.log(`\n📅 Data created today (${today}):`)

  const { count: todayAssets } = await supabase
    .from('basic_assets')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', `${today}T00:00:00`)
  console.log(`   - basic_assets: ${todayAssets}`)

  const { count: todayResources } = await supabase
    .from('user_resources')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', `${today}T00:00:00`)
  console.log(`   - user_resources: ${todayResources}`)

  const { count: todayContracts } = await supabase
    .from('contracts')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', `${today}T00:00:00`)
  console.log(`   - contracts: ${todayContracts}`)

  console.log('\n✅ Data check completed!\n')
}

checkData().catch(console.error)
