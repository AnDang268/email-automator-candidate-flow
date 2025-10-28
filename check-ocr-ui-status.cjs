const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://bgphmcqbcnmeqobbmqip.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhtY3FiY25tZXFvYmJtcWlwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyOTE0MzE3NCwiZXhwIjoyMDQ0NzE5MTc0fQ.YlB8qPt8_b_OOpSslhRLqvV7aWoOAaI6gPjHrNGaIEY'

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkOCRStatus() {
  console.log('🔍 CHECKING OCR DATABASE STATUS...\n')
  
  try {
    // 1. Check providers
    console.log('📋 OCR PROVIDERS:')
    const { data: providers, error: providerError } = await supabase
      .from('ocr_provider_configs')
      .select('*')
      .order('priority')
    
    if (providerError) {
      console.error('❌ Provider error:', providerError)
      return
    }
    
    if (providers?.length) {
      providers.forEach(p => {
        console.log(`  - ${p.provider_id}: ${p.display_name} (Priority: ${p.priority}, Enabled: ${p.enabled})`)
      })
    } else {
      console.log('  ❌ No providers found!')
    }
    
    // 2. Check instances
    console.log('\n🎯 OCR INSTANCES:')
    const { data: instances, error: instanceError } = await supabase
      .from('ocr_instance_configs')
      .select(`
        *,
        provider_config:ocr_provider_configs(provider_id, display_name)
      `)
      .order('priority')
    
    if (instanceError) {
      console.error('❌ Instance error:', instanceError)
      return
    }
    
    if (instances?.length) {
      instances.forEach(i => {
        const hasKey = i.credentials?.api_key || i.credentials?.public_key ? '🔑 Has Key' : '❌ No Key'
        const defaultStatus = i.is_default ? '⭐ DEFAULT' : ''
        console.log(`  - ${i.instance_name}`)
        console.log(`    Provider: ${i.provider_config?.display_name}`)
        console.log(`    Priority: ${i.priority}, Enabled: ${i.enabled} ${defaultStatus}`)
        console.log(`    API Status: ${hasKey}`)
        if (i.credentials?.public_key) {
          console.log(`    Public Key: ${i.credentials.public_key.substring(0, 20)}...`)
        }
        if (i.credentials?.api_key) {
          console.log(`    API Key: ${i.credentials.api_key.substring(0, 15)}...`)
        }
        console.log('')
      })
    } else {
      console.log('  ❌ No instances found!')
    }
    
    // 3. Check if old config still exists
    console.log('🔍 OLD CONFIG CHECK:')
    const { data: oldConfig } = await supabase
      .from('app_config')
      .select('config_value')
      .eq('config_key', 'ocr_providers_list')
      .single()
    
    if (oldConfig?.config_value) {
      console.log('  ⚠️  Old config still exists in app_config!')
      console.log('  Old providers:', JSON.stringify(oldConfig.config_value, null, 2))
    } else {
      console.log('  ✅ Old config cleaned up or not found')
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

checkOCRStatus()