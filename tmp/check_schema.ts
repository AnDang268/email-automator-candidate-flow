
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const supabase = createClient(supabaseUrl, supabaseKey)

async function checkSchema() {
  const { data, error } = await supabase.rpc('exec_sql', { 
    sql: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'company_info'" 
  })
  
  if (error) {
    console.error('Error fetching schema:', error)
    // Fallback if rpc failed
    const { data: sampleData, error: sampleError } = await supabase
      .from('company_info')
      .select('*')
      .limit(1)
    
    if (sampleError) {
      console.error('Sample Error:', sampleError)
    } else {
      console.log('Sample Data Structure:', Object.keys(sampleData[0] || {}))
    }
  } else {
    console.log('Columns:', JSON.stringify(data, null, 2))
  }
}

checkSchema()
