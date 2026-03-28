
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const supabase = createClient(supabaseUrl, supabaseKey)

async function checkCompanies() {
  const { data, error } = await supabase
    .from('company_info')
    .select('*')
  
  if (error) {
    console.error('Error:', error)
  } else {
    console.log('Companies:', JSON.stringify(data, null, 2))
  }
}

checkCompanies()
