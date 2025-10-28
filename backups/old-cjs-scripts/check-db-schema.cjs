const { createClient } = require('@supabase/supabase-js');

const client = createClient(
  'https://gfsokdunlgahmjdarwgf.supabase.co', 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw'
);

async function checkActualSchema() {
  console.log('í´ CHECKING ACTUAL DATABASE SCHEMA');
  console.log('==================================');
  
  // Test 1: Try config_key/config_value (OLD schema)
  console.log('\n1ï¸âƒ£ Testing OLD schema (config_key/config_value):');
  try {
    const { data, error } = await client
      .from('app_config')
      .select('config_key, config_value')
      .limit(1);
    
    if (error) {
      console.log('âŒ OLD schema FAILED:', error.message);
      console.log('   Error code:', error.code);
      console.log('   Error details:', error.details);
    } else {
      console.log('âœ… OLD schema WORKS! Data:', data?.length || 0, 'records');
    }
  } catch (e) {
    console.log('âŒ OLD schema EXCEPTION:', e.message);
  }
  
  // Test 2: Try key/value (NEW schema)
  console.log('\n2ï¸âƒ£ Testing NEW schema (key/value):');
  try {
    const { data, error } = await client
      .from('app_config')
      .select('key, value')
      .limit(1);
    
    if (error) {
      console.log('âŒ NEW schema FAILED:', error.message);
      console.log('   Error code:', error.code);
      console.log('   Error details:', error.details);
    } else {
      console.log('âœ… NEW schema WORKS! Data:', data?.length || 0, 'records');
    }
  } catch (e) {
    console.log('âŒ NEW schema EXCEPTION:', e.message);
  }
  
  // Test 3: Get actual column names
  console.log('\n3ï¸âƒ£ Getting actual table structure:');
  try {
    const { data, error } = await client
      .from('app_config')
      .select('*')
      .limit(1);
    
    if (data && data.length > 0) {
      console.log('âœ… ACTUAL COLUMNS:', Object.keys(data[0]));
      console.log('í³‹ Sample record:', data[0]);
    } else if (error) {
      console.log('âŒ Structure check failed:', error.message);
    } else {
      console.log('âš ï¸ No data in table');
    }
  } catch (e) {
    console.log('âŒ Structure exception:', e.message);
  }
}

checkActualSchema().then(() => {
  console.log('\ní¾¯ CONCLUSION:');
  console.log('Check the results above to determine which schema is correct.');
  process.exit(0);
}).catch(e => {
  console.error('í²¥ Fatal error:', e);
  process.exit(1);
});
